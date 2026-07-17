const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getMessaging } = require("firebase-admin/messaging");

initializeApp();

// Set the region to match the Firestore database.
const runtimeOpts = {
  region: 'asia-south1',
};

// Renamed the function to force a completely new build environment.
exports.sendNewPushNotification = onDocumentCreated(
    { document: "artifacts/my-mantraess-app/public/data/notifications/{notificationId}", ...runtimeOpts }, 
    async (event) => {
        const snapshot = event.data;
        if (!snapshot) {
            console.log("No data associated with the event");
            return;
        }
        const notificationData = snapshot.data();
        const userId = notificationData.userId;

        if (!userId) {
            console.log("No userId found in the notification document.");
            return;
        }

        const db = getFirestore();
        const userRef = db.collection("artifacts/my-mantraess-app/public/data/users").doc(userId);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            console.log(`User document not found for userId: ${userId}`);
            return;
        }

        const userData = userDoc.data();
        const tokens = userData.fcmTokens;

        if (!tokens || tokens.length === 0) {
            console.log(`No FCM tokens found for user: ${userId}`);
            return;
        }

        console.log(`Sending notifications to ${tokens.length} token(s) for user ${userId}.`);

        const messaging = getMessaging();
        const tokensToRemove = [];
        
        const sendPromises = tokens.map(token => {
            const message = {
                notification: {
                    title: notificationData.title || "New Notification",
                    body: notificationData.message || "You have a new update.",
                },
                data: {
                    title: notificationData.title || "New Notification",
                    body: notificationData.message || "You have a new update.",
                },
                token: token,
            };

            return messaging.send(message)
                .then(response => {
                    console.log('Successfully sent message to a token for user:', userId);
                })
                .catch(error => {
                    console.error('Failure sending notification to a token for user:', userId, error);
                    if (error.code === 'messaging/invalid-registration-token' ||
                        error.code === 'messaging/registration-token-not-registered') {
                        tokensToRemove.push(token);
                    }
                });
        });

        await Promise.all(sendPromises);

        if (tokensToRemove.length > 0) {
            console.log(`Removing ${tokensToRemove.length} invalid tokens.`);
            await userRef.update({
                fcmTokens: FieldValue.arrayRemove(...tokensToRemove)
            });
        }
    });
