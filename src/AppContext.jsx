import React, { useState, createContext, useContext, useMemo, useEffect, useRef, useCallback } from 'react';
import { onAuthStateChanged, signInWithPhoneNumber, RecaptchaVerifier, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc, writeBatch, onSnapshot, query, where, serverTimestamp, orderBy, arrayUnion, limit, deleteField } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, db, storage } from './firebase';
import { initialDb } from './initialData';

export const AppContext = createContext();

export const appId = 'my-mantraess-app';

const getExtensionFromMimeType = (mimeType) => {
    if (!mimeType) return 'bin';
    const mimeMap = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'application/pdf': 'pdf',
        'application/msword': 'doc',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
        'text/plain': 'txt',
        'application/vnd.ms-excel': 'xls',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
        'application/zip': 'zip',
    };
    if (mimeMap[mimeType]) {
        return mimeMap[mimeType];
    }
    const parts = mimeType.split('/');
    // handle things like image/svg+xml
    return parts.length > 1 ? parts[1].split('+')[0] : 'bin';
};

// Helper to convert Base64 string back to a File object
const base64StringtoFile = (base64String, filename) => {
    const arr = base64String.split(',');
    // Handle both prefixed (data:mime/type;base64,...) and raw base64 strings
    const mime = arr.length > 1 ? (arr[0].match(/:(.*?);/)?.[1] || 'application/octet-stream') : 'application/octet-stream';
    const bstr = atob(arr.length > 1 ? arr[1] : arr[0]);

    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
};

export const AppProvider = ({ children }) => {
    const [dbState, setDbState] = useState({ users: [], units: [], complaints: [], notices: [], events: [], vendors: [], infoRequests: [], dues: [], tasks: [], customResidentFields: [], customVendorFields: [], customComplaintCategories: [], notifications: [], auditLog: [], duesUploadHistory: [], dashboardBanner: [], bannerChatMessages: [], communityInfo: {}, expenses: [] });
    const [currentUser, setCurrentUser] = useState(null);
    const [realUser, setRealUser] = useState(null);
    const [activeView, setActiveView] = useState('dashboard');
    const [activeBannerId, setActiveBannerId] = useState(null);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [complaintFilter, setComplaintFilter] = useState(null);
    const [requestFilter, setRequestFilter] = useState(null);
    const [initialAction, setInitialAction] = useState(null);
    const [directoryView, setDirectoryView] = useState('residents');
    const [isLoading, setIsLoading] = useState(true);
    const [expenseReportDate, setExpenseReportDate] = useState(null);
    const isInitialNotificationsLoad = useRef(true);
    const activeFileInputRef = useRef(null); // Ref to store the active file input
    const [tutorialStep, setTutorialStep] = useState(0); // 0 = inactive, 1, 2, 3 for steps
    const [imageCache, setImageCache] = useState({});

    useEffect(() => {
        // Set persistence at the very beginning
        setPersistence(auth, browserLocalPersistence)
            .catch((error) => {
                console.error("Error setting Firebase auth persistence", error);
            });
    }, []);

    const triggerTutorial = useCallback((step) => {
        if (!currentUser) return;

        const isAndroidApp = window.Android && typeof window.Android.showFcmNotification === 'function';
        const isMobileView = window.innerWidth < 768;

        // Delay the tutorial to prevent race conditions on app launch.
        setTimeout(() => {
            if (!isAndroidApp && !isMobileView) return;
            
            const tutorialDisabled = localStorage.getItem(`tutorialDisabled-${currentUser.id}`);
            if (tutorialDisabled) return;
            setTutorialStep(step);
        }, 300);
    }, [currentUser]);

    const advanceTutorial = useCallback(() => {
        setTutorialStep(prev => prev + 1);
    }, []);

    const finishTutorial = useCallback((doNotShowAgain) => {
        if (!currentUser) return;
        if (doNotShowAgain) {
            localStorage.setItem(`tutorialDisabled-${currentUser.id}`, 'true');
        }
        setTutorialStep(0);
    }, [currentUser]);

    // Effect for Native File Chooser Integration
    useEffect(() => {
        const handleFileClick = (event) => {
            const target = event.target;
            if (target.tagName === 'INPUT' && target.type === 'file') {
                if (window.Android && typeof window.Android.openFileChooser === 'function') {
                    event.preventDefault();
                    activeFileInputRef.current = target;
                    window.Android.openFileChooser();
                }
            }
        };

        window.handleFileSelection = (base64Data, fileName) => {
            if (activeFileInputRef.current && base64Data && fileName) {
                try {
                    const decodedFileName = decodeURIComponent(fileName);
                    const lastSlashIndex = decodedFileName.lastIndexOf('/');
                    const extractedFileName = lastSlashIndex !== -1 ? decodedFileName.substring(lastSlashIndex + 1) : decodedFileName;

                    const file = base64StringtoFile(base64Data, extractedFileName);
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    activeFileInputRef.current.files = dataTransfer.files;

                    const changeEvent = new Event('change', { bubbles: true });
                    activeFileInputRef.current.dispatchEvent(changeEvent);
                } catch (error) {
                    console.error('Error processing native file:', error);
                }
            }
            activeFileInputRef.current = null;
        };

        document.addEventListener('click', handleFileClick, true);

        return () => {
            document.removeEventListener('click', handleFileClick, true);
            delete window.handleFileSelection;
        };
    }, []);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
                try {
                    let phoneNumber = user.phoneNumber;
                    if (!phoneNumber) {
                        console.warn("User object doesn't have phone number, reloading...");
                        await user.reload();
                        phoneNumber = user.phoneNumber;
                    }
    
                    if (!phoneNumber) {
                        console.error("Failed to get phone number from Firebase user object after reload. Signing out.");
                        await auth.signOut();
                        setIsLoading(false);
                        return;
                    }

                    const userPhoneNumber10Digit = phoneNumber.slice(3);
                    const userPhoneNumberPrefixed = phoneNumber;

                    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
                    const q = query(usersRef, where("phone", "in", [userPhoneNumber10Digit, userPhoneNumberPrefixed]));
                    const querySnapshot = await getDocs(q);

                    if (!querySnapshot.empty) {
                        const userDoc = querySnapshot.docs[0];
                        const userData = { id: userDoc.id, ...userDoc.data() };

                        if (!userData.uid || userData.uid !== user.uid) {
                            console.warn(`UID mismatch or missing! Firestore UID: ${userData.uid}, Auth UID: ${user.uid}. Updating Firestore...`);
                            await updateDoc(userDoc.ref, { uid: user.uid });
                            userData.uid = user.uid;
                        }

                        setCurrentUser(userData);
                        setActiveView('dashboard');
                        setIsSidebarOpen(false);
                        if (userData.role === 'super_admin') {
                            setRealUser(userData);
                        }

                        const isAndroidApp = window.Android && typeof window.Android.showFcmNotification === 'function';
                        const isMobileView = window.innerWidth < 768;

                        if (isAndroidApp || isMobileView) {
                            const tutorialDisabled = localStorage.getItem(`tutorialDisabled-${userData.id}`);
                            if (!tutorialDisabled) {
                                setTimeout(() => {
                                    setTutorialStep(1);
                                }, 300);
                            }
                        }

                    } else {
                        console.warn("Auth successful, but no matching user found in Firestore. Signing out.");
                        await auth.signOut();
                    }
                } catch (firestoreError) {
                    console.error("Error during Firestore user lookup:", firestoreError);
                    await auth.signOut();
                }
            } else {
                setCurrentUser(null);
                setRealUser(null);
                setIsSidebarOpen(false);
            }
            setIsLoading(false);
        });

        return () => {
            unsubscribeAuth();
        }
    }, []);

    useEffect(() => {
        if (!db) return;
    
        // State for raw data to avoid race conditions
        let rawBanners = [];
        let rawChatMessages = [];
    
        // Function to compute banners with counts
        const computeBannersWithCounts = () => {
            return rawBanners.map(banner => {
                if (banner.id === 'settings') return banner;
                const count = rawChatMessages.filter(m => m.bannerId === banner.id).length;
                return { ...banner, chatCount: count };
            });
        };
    
        // Handle banner updates
        const unsubBanners = onSnapshot(query(collection(db, 'artifacts', appId, 'public', 'data', 'dashboardBanner')), (snapshot) => {
            rawBanners = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const bannersWithCounts = computeBannersWithCounts();
            setDbState(prev => ({ ...prev, dashboardBanner: bannersWithCounts }));
        }, (error) => console.error("Firestore snapshot error on collection 'dashboardBanner':", error));
    
        // Handle chat message updates
        const unsubChats = onSnapshot(query(collection(db, 'artifacts', appId, 'public', 'data', 'bannerChatMessages')), (snapshot) => {
            rawChatMessages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            const bannersWithCounts = computeBannersWithCounts();
            setDbState(prev => ({ ...prev, bannerChatMessages: rawChatMessages, dashboardBanner: bannersWithCounts }));
        }, (error) => console.error("Firestore snapshot error on collection 'bannerChatMessages':", error));
    
        // Handle other collections
        const otherCollectionNames = [...Object.keys(initialDb), 'auditLog', 'duesUploadHistory', 'metadata', 'expenses']
            .filter(name => name !== 'dashboardBanner' && name !== 'bannerChatMessages');
    
        const otherUnsubscribes = otherCollectionNames.map(name => {
            if (name === 'metadata') {
                const metaDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'metadata', 'dues');
                return onSnapshot(metaDocRef, (doc) => {
                    if (doc.exists()) {
                        setDbState(prevDb => ({ ...prevDb, duesLastUpdated: doc.data().lastUpdated }));
                    }
                });
            }
    
            const q = query(collection(db, 'artifacts', appId, 'public', 'data', name));
            return onSnapshot(q, (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setDbState(prevDb => ({ ...prevDb, [name]: data }));
            }, (error) => {
                console.error(`Firestore snapshot error on collection '${name}':`, error);
            });
        });

        const communityInfoRef = doc(db, 'artifacts', appId, 'public', 'data', 'communityInfo', 'details');
        const unsubCommunityInfo = onSnapshot(communityInfoRef, (doc) => {
            if (doc.exists()) {
                setDbState(prev => ({ ...prev, communityInfo: doc.data() }));
            }
        }, (error) => console.error("Firestore snapshot error on communityInfo:", error));
    
        const allUnsubscribes = [...otherUnsubscribes, unsubBanners, unsubChats, unsubCommunityInfo];
    
        return () => {
            allUnsubscribes.forEach(unsub => unsub());
        };
    }, [db]);

    useEffect(() => {
        if (!currentUser) {
            setDbState(prev => ({ ...prev, notifications: [] }));
            isInitialNotificationsLoad.current = true;
            return;
        }

        const q = query(
            collection(db, 'artifacts', appId, 'public', 'data', 'notifications'),
            where('userId', '==', currentUser.id),
            orderBy('timestamp', 'desc')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (!isInitialNotificationsLoad.current) {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === "added") {
                        const newNotifData = change.doc.data();
                        if (newNotifData.actorId !== currentUser.id && !newNotifData.read) {
                            const isAndroidApp = !!window.Android;
                            if (!isAndroidApp) {
                                const audio = new Audio('/notification.mp3');
                                audio.play().catch(e => console.error("Error playing notification sound:", e));
                            }
                        }
                    }
                });
            }
            isInitialNotificationsLoad.current = false;

            const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            setDbState(prev => ({ ...prev, notifications: notifs }));

        }, (err) => console.error("Error fetching notifications:", err));

        return () => {
            unsubscribe();
            isInitialNotificationsLoad.current = true;
        };
    }, [currentUser]);

    useEffect(() => {
        if ('setAppBadge' in navigator) {
            if (!currentUser) {
                navigator.clearAppBadge().catch(error => console.error("Badge clear error:", error));
                return;
            }
            const unreadCount = dbState.notifications.filter(n => !n.read).length;
            if (unreadCount > 0) {
                navigator.setAppBadge(unreadCount).catch(error => console.error("Badge set error:", error));
            } else {
                navigator.clearAppBadge().catch(error => console.error("Badge clear error:", error));
            }
        }
    }, [dbState.notifications, currentUser]);

    const actions = useMemo(() => {
        const allActions = {
            addExpense: async (expenseData) => {
                const expenseRef = collection(db, 'artifacts', appId, 'public', 'data', 'expenses');
                await addDoc(expenseRef, {
                    ...expenseData,
                    createdAt: serverTimestamp(),
                    createdBy: currentUser.id,
                });
                allActions.addAuditLog('addExpense', { expenseData });
            },
            saveFCMToken: async (userId, token) => {
                if (!userId || !token) return;
                try {
                    const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', userId);
                    await updateDoc(userRef, {
                        fcmTokens: arrayUnion(token),
                        fcmToken: deleteField()
                    });
                } catch (error) {
                    console.error("Error saving FCM token:", error);
                }
            },
            uploadDues: async (newDues, lastUpdated, fileName, fileType) => {
                const batch = writeBatch(db);
                const duesCollectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'dues');
                const existingDuesSnapshot = await getDocs(duesCollectionRef);
                existingDuesSnapshot.forEach(doc => {
                    batch.delete(doc.ref);
                });
                newDues.forEach(due => {
                    const newDueRef = doc(duesCollectionRef);
                    batch.set(newDueRef, due);
                });
                const newHistoryEntry = {
                    id: `hist-${Date.now()}`,
                    fileName,
                    fileType,
                    uploadedBy: currentUser.name,
                    uploadDate: lastUpdated.toISOString(),
                    dataSample: newDues.slice(0, 5)
                };
                const historyRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'duesUploadHistory'));
                batch.set(historyRef, newHistoryEntry);
                const metadataRef = doc(db, 'artifacts', appId, 'public', 'data', 'metadata', 'dues');
                batch.set(metadataRef, { lastUpdated: lastUpdated.toISOString() });
                await batch.commit();
            },
            deleteDues: async (historyId) => {
                const batch = writeBatch(db);
                const duesCollectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'dues');
                const existingDuesSnapshot = await getDocs(duesCollectionRef);
                existingDuesSnapshot.forEach(doc => {
                    batch.delete(doc.ref);
                });
                const historyRef = doc(db, 'artifacts', appId, 'public', 'data', 'duesUploadHistory', historyId);
                batch.delete(historyRef);
                const metadataRef = doc(db, 'artifacts', appId, 'public', 'data', 'metadata', 'dues');
                batch.delete(metadataRef);
                await batch.commit();
            },
            addAuditLog: async (action, details) => {
                const auditLogRef = collection(db, 'artifacts', appId, 'public', 'data', 'auditLog');
                await addDoc(auditLogRef, {
                    action,
                    details,
                    timestamp: serverTimestamp(),
                    user: {
                        id: currentUser.id,
                        name: currentUser.name,
                        role: currentUser.role
                    }
                });
            },
            sendFirebaseOtp: async (mobileNumber, recaptchaContainerId) => {
                const cleanedMobileNumber = String(mobileNumber).trim();
                const prefixedMobileNumber = `+91${cleanedMobileNumber}`;

                try {
                    const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
                    const q = query(usersRef, where("phone", "in", [cleanedMobileNumber, prefixedMobileNumber]));
                    const querySnapshot = await getDocs(q);

                    if (querySnapshot.empty) {
                        return { success: false, message: "This mobile number is not registered with the society." };
                    }

                    window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
                        'size': 'invisible',
                        'callback': (response) => {},
                        'error-callback': (error) => {}
                    });

                    await window.recaptchaVerifier.render();

                    const confirmationResult = await signInWithPhoneNumber(auth, prefixedMobileNumber, window.recaptchaVerifier);
                    return { success: true, confirmationResult };
                } catch (error) {
                    console.error("Error in sendFirebaseOtp:", error);
                    if (window.recaptchaVerifier) {
                        window.recaptchaVerifier.clear();
                        delete window.recaptchaVerifier;
                    }
                    return { success: false, message: "An error occurred while sending the OTP. Please try again." };
                }
            },
            verifyFirebaseOtp: async (otp, confirmationResult) => {
                if (!confirmationResult) {
                    console.error("verifyFirebaseOtp called without a confirmationResult object.");
                    return { success: false, message: "Please send OTP first." };
                }
                try {
                    const result = await confirmationResult.confirm(otp);
                    const user = result.user;

                    if (user && user.phoneNumber) {
                        const userPhoneNumber10Digit = user.phoneNumber.slice(3);
                        const userPhoneNumberPrefixed = user.phoneNumber;
            
                        const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
                        const q = query(usersRef, where("phone", "in", [userPhoneNumber10Digit, userPhoneNumberPrefixed]));
                        const querySnapshot = await getDocs(q);
            
                        if (!querySnapshot.empty) {
                            const userDoc = querySnapshot.docs[0];
                            try {
                                await updateDoc(userDoc.ref, { lastLogin: serverTimestamp() });
                            } catch (updateError) {
                                console.error("!!! FAILED to update lastLogin for user:", userDoc.id, updateError);
                            }
                        } else {
                            console.warn("User authenticated with OTP, but not found in Firestore database during login.", user.phoneNumber);
                        }
                    } else {
                        console.warn("User authenticated with OTP, but user object or phone number was missing.", user);
                    }

                    return { success: true };
                } catch (error) {
                    console.error("OTP verification failed with error object:", error);
                    if (error.code === 'auth/invalid-verification-code') {
                        return { success: false, message: "Invalid OTP. Please try again." };
                    } else if (error.code === 'auth/code-expired') {
                        return { success: false, message: "OTP has expired. Please resend." };
                    } else {
                        return { success: false, message: "An unexpected error occurred. Please try again." };
                    }
                }
            },
            logout: async () => {
                setCurrentUser(null);
                setRealUser(null);
                setIsSidebarOpen(false);
                await auth.signOut();
            },
            switchUser: async (userId) => {
                const userDoc = await getDoc(doc(db, 'artifacts', appId, 'public', 'data', 'users', userId));
                if (userDoc.exists()) {
                    setCurrentUser(Object.assign(userDoc.data(), { id: userDoc.id }));
                    setActiveView('dashboard');
                }
            },
            stopImpersonating: () => {
                if (realUser) {
                    setCurrentUser(realUser);
                    setActiveView('dashboard');
                }
            },
            addNotification: async (notificationData, targetRole = null, forceRead = false) => {
                const actorId = currentUser?.id;

                const createNotificationPayload = (userId) => ({
                    ...notificationData,
                    userId,
                    timestamp: serverTimestamp(),
                    read: forceRead || userId === actorId,
                    actorId,
                });

                if (targetRole) {
                    const usersToNotify = dbState.users.filter(u => u.role === targetRole);
                    const batch = writeBatch(db);
                    usersToNotify.forEach(user => {
                        const notifRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'notifications'));
                        batch.set(notifRef, createNotificationPayload(user.id));
                    });
                    await batch.commit();
                } else if (notificationData.userId) {
                    const notificationsRef = collection(db, 'artifacts', appId, 'public', 'data', 'notifications');
                    await addDoc(notificationsRef, createNotificationPayload(notificationData.userId));
                }
            },
            markNotificationAsRead: async (notificationId) => {
                const notifRef = doc(db, 'artifacts', appId, 'public', 'data', 'notifications', notificationId);
                await updateDoc(notifRef, { read: true });
            },
            markAllNotificationsAsRead: async () => {
                if (!currentUser) return;
                const unreadNotifs = dbState.notifications.filter(n => !n.read && n.userId === currentUser.id);
                if (unreadNotifs.length === 0) return;

                const batch = writeBatch(db);
                unreadNotifs.forEach(notif => {
                    const notifRef = doc(db, 'artifacts', appId, 'public', 'data', 'notifications', notif.id);
                    batch.update(notifRef, { read: true });
                });
                await batch.commit();
            },
            refreshNotifications: async () => {
                if (!currentUser) return;
                try {
                    const q = query(
                        collection(db, 'artifacts', appId, 'public', 'data', 'notifications'),
                        where('userId', '==', currentUser.id),
                        orderBy('timestamp', 'desc')
                    );
                    const snapshot = await getDocs(q);
                    const notifs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                    setDbState(prev => ({ ...prev, notifications: notifs }));
                } catch (error) {
                    console.error("Error manually refreshing notifications:", error);
                }
            },
            refreshAppData: async () => {
                if (!db) return;
                try {
                    const updates = {};
                    // Refresh main collections
                    const collectionNames = [...Object.keys(initialDb), 'auditLog', 'duesUploadHistory', 'bannerChatMessages'];
                    for (const name of collectionNames) {
                        const q = query(collection(db, 'artifacts', appId, 'public', 'data', name));
                        const snapshot = await getDocs(q);
                        updates[name] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    }
            
                    // Refresh metadata
                    const metaDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'metadata', 'dues');
                    const metaDoc = await getDoc(metaDocRef);
                    if (metaDoc.exists()) {
                        updates.duesLastUpdated = metaDoc.data().lastUpdated;
                    }
            
                    // Refresh notifications for current user
                    if (currentUser) {
                        const q = query(
                            collection(db, 'artifacts', appId, 'public', 'data', 'notifications'),
                            where('userId', '==', currentUser.id),
                            orderBy('timestamp', 'desc')
                        );
                        const snapshot = await getDocs(q);
                        updates.notifications = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                    }
                    
                    setDbState(prev => ({ ...prev, ...updates }));
                } catch (error) {
                    console.error("Error during manual app data refresh:", error);
                }
            },
            addResident: async (residentDataWithFiles) => {
                const { customData, ...restOfData } = residentDataWithFiles;
                const finalCustomData = { ...(customData || {}) };
                const newUserId = `user-${Date.now()}`;

                for (const fieldId in finalCustomData) {
                    const value = finalCustomData[fieldId];
                    if (value instanceof File) {
                        const storageRef = ref(storage, `resident_documents/${newUserId}/${fieldId}/${value.name}`);
                        await uploadBytes(storageRef, value);
                        finalCustomData[fieldId] = await getDownloadURL(storageRef);
                    }
                }

                const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', newUserId);
                await setDoc(userRef, { ...restOfData, customData: finalCustomData, id: newUserId });

                const q = query(collection(db, 'artifacts', appId, 'public', 'data', 'units'), where("number", "==", restOfData.unit));
                const unitSnapshot = await getDocs(q);

                const unitUpdateData = { status: 'occupied' };
                if (restOfData.type === 'resident') {
                    unitUpdateData.ownerId = newUserId;
                    unitUpdateData.residentId = newUserId;
                } else if (restOfData.type === 'owner') {
                    unitUpdateData.ownerId = newUserId;
                    unitUpdateData.residentId = null;
                } else if (restOfData.type === 'tenant') {
                    unitUpdateData.residentId = newUserId;
                }

                if (!unitSnapshot.empty) {
                    const unitDoc = unitSnapshot.docs[0];
                    await updateDoc(unitDoc.ref, unitUpdateData);
                } else {
                    await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'units'), {
                        id: `unit-${Date.now()}`,
                        number: restOfData.unit,
                        ...unitUpdateData
                    });
                }
                allActions.addAuditLog('addResident', { residentName: restOfData.name, unit: restOfData.unit });
            },
            updateResident: async (residentDataWithFiles) => {
                const { id: residentId, customData, ...restOfData } = residentDataWithFiles;

                if (typeof residentId !== 'string' || !residentId) {
                    console.error("CRITICAL: updateResident was called with an invalid ID.", residentId);
                    alert("Update failed: A critical error occurred (Invalid User ID). Please contact support.");
                    return;
                }

                const finalCustomData = { ...(customData || {}) };
                const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', residentId);

                try {
                    const oldUserDoc = await getDoc(userRef);
                    if (!oldUserDoc.exists()) {
                        console.error("Attempted to update a user that does not exist:", residentId);
                        return;
                    }
                    const oldUserData = oldUserDoc.data();
                    const oldUnitNumber = oldUserData.unit;
                    const oldPhoneNumber = oldUserData.phone;
                    const newPhoneNumber = restOfData.phone;

                    if (newPhoneNumber && newPhoneNumber !== oldPhoneNumber) {
                        const usersRef = collection(db, 'artifacts', appId, 'public', 'data', 'users');
                        const q = query(usersRef, where("phone", "==", newPhoneNumber));
                        const querySnapshot = await getDocs(q);
                        
                        const isPhoneNumberTaken = !querySnapshot.empty && querySnapshot.docs.some(doc => doc.id !== residentId);

                        if (isPhoneNumberTaken) {
                            alert("This phone number is already registered to another user.");
                            return; 
                        }

                        if (oldUserData.uid) {
                            console.warn(`IMPORTANT: Phone number for user ${residentId} changed from ${oldPhoneNumber} to ${newPhoneNumber}. A backend function must be triggered to update the user in Firebase Authentication.`);
                        }
                    }

                    for (const fieldId in finalCustomData) {
                        const value = finalCustomData[fieldId];
                        if (value instanceof File) {
                            const storageRef = ref(storage, `resident_documents/${residentId}/${fieldId}/${value.name}`);
                            await uploadBytes(storageRef, value);
                            finalCustomData[fieldId] = await getDownloadURL(storageRef);
                        }
                    }

                    await updateDoc(userRef, { ...restOfData, customData: finalCustomData });

                    if (oldUnitNumber && oldUnitNumber !== restOfData.unit) {
                        const oldUnitQuery = query(collection(db, 'artifacts', appId, 'public', 'data', 'units'), where("number", "==", oldUnitNumber));
                        const oldUnitSnap = await getDocs(oldUnitQuery);
                        if(!oldUnitSnap.empty) {
                            await updateDoc(oldUnitSnap.docs[0].ref, { residentId: null, status: 'vacant' });
                        }

                        const newUnitQuery = query(collection(db, 'artifacts', appId, 'public', 'data', 'units'), where("number", "==", restOfData.unit));
                        const newUnitSnap = await getDocs(newUnitQuery);
                        if(!newUnitSnap.empty) {
                            await updateDoc(newUnitSnap.docs[0].ref, { residentId: residentId, status: 'occupied' });
                        }
                    }
                    allActions.addAuditLog('updateResident', { residentId: residentId, residentName: restOfData.name });

                } catch (error) {
                    console.error("Error updating resident:", error);
                    alert(`Failed to update user. Error: ${error.message}`);
                }
            },
            deleteResident: async (residentId) => {
                if (typeof residentId !== 'string' || !residentId) {
                    console.error("CRITICAL: deleteResident was called with an invalid ID.", residentId);
                    alert("Deletion failed: A critical error occurred (Invalid ID). Please contact support.");
                    return;
                }

                const residentDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', residentId);
                
                try {
                    const residentDoc = await getDoc(residentDocRef);

                    if (!residentDoc.exists()) {
                        console.warn("User to delete not in Firestore.");
                        return;
                    }

                    const residentData = residentDoc.data();
                    const { unit: unitNumber, type: userType, uid, name } = residentData;

                    const batch = writeBatch(db);

                    batch.delete(residentDocRef);

                    if (unitNumber) {
                        const unitsQuery = query(collection(db, 'artifacts', appId, 'public', 'data', 'units'), where("number", "==", unitNumber));
                        const unitSnapshot = await getDocs(unitsQuery);

                        if (!unitSnapshot.empty) {
                            const unitDocRef = unitSnapshot.docs[0].ref;
                            const unitData = unitSnapshot.docs[0].data();
                            const updateData = {};

                            if (userType === 'tenant') {
                                if (unitData.residentId === residentId) {
                                    updateData.residentId = null;
                                    updateData.status = 'vacant';
                                }
                            } else if (userType === 'owner') {
                                if (unitData.ownerId === residentId) {
                                    updateData.ownerId = null;
                                    if (!unitData.residentId) {
                                        updateData.status = 'vacant';
                                    }
                                }
                            } else if (userType === 'resident') {
                                if (unitData.ownerId === residentId) {
                                    updateData.ownerId = null;
                                }
                                if (unitData.residentId === residentId) {
                                    updateData.residentId = null;
                                }
                                updateData.status = 'vacant';
                            }
                            
                            if (Object.keys(updateData).length > 0) {
                                batch.update(unitDocRef, updateData);
                            }
                        }
                    }

                    await batch.commit();

                    allActions.addAuditLog('deleteResident', { residentId, residentName: name });

                    if (uid) {
                        console.warn(`SUCCESS: User ${name} (${residentId}) deleted from Firestore. Please ensure a backend function is triggered to delete the Firebase Auth user with UID: ${uid}`);
                    }

                } catch (error) {
                    console.error("Failed to delete resident:", error);
                    alert(`Failed to delete user. Error: ${error.message}`);
                }
            },
            updateUserRole: async (userId, newRole) => {
                const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', userId);
                await updateDoc(userRef, { role: newRole });
                const userDoc = await getDoc(userRef);
                const userData = userDoc.data();
                allActions.addAuditLog('updateUserRole', { userId, userName: userData.name, newRole });
            },
            addInfoRequest: async (requestData) => {
                const newReqId = `req-${Date.now()}`;
                const reqRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', newReqId);
                await setDoc(reqRef, { ...requestData, ticketId: newReqId, id: newReqId, requestedBy: currentUser.id, requestDate: serverTimestamp(), status: 'Pending', document: null, messages: [] });
                allActions.addAuditLog('addInfoRequest', { title: requestData.title, requestedFrom: requestData.requestedFrom });

                allActions.addNotification({
                    userId: requestData.requestedFrom,
                    title: `New Information Request`,
                    message: `You have a new information request titled \"${requestData.title}\" from the society office.`,
                    type: 'request'
                });
            },
            addInfoRequestMessage: async (requestId, messageText) => {
                const requestRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', requestId);
                const requestDoc = await getDoc(requestRef);
                if (requestDoc.exists()) {
                    const requestData = requestDoc.data();
                    const updatedMessages = [...(requestData.messages || []), {
                        senderId: currentUser.id,
                        senderName: currentUser.name,
                        text: messageText,
                        timestamp: new Date(),
                        readBy: [currentUser.id]
                    }];
                    await updateDoc(requestRef, { messages: updatedMessages });
                    allActions.addAuditLog('addInfoRequestMessage', { requestId, messageText });
            
                    const isUserAdmin = ['manager', 'committee_member', 'committee_admin', 'super_admin'].includes(currentUser.role);
                    const requestRecipientId = requestData.requestedFrom;
            
                    const notifTitle = `New Message on Request #${requestData.ticketId}`;
                    const notifMessage = `${currentUser.name}: ${messageText}`;
            
                    if (isUserAdmin) {
                        if (requestRecipientId !== currentUser.id) {
                            const recipient = dbState.users.find(u => u.id === requestRecipientId);
                            const isRecipientAdmin = ['manager', 'committee_member', 'committee_admin', 'super_admin'].includes(recipient?.role);
                            allActions.addNotification({
                                userId: requestRecipientId,
                                title: notifTitle,
                                message: notifMessage,
                                type: 'request_message',
                                entityId: requestId
                            }, null, isRecipientAdmin);
                        }
                    } else {
                        const adminRoles = ['manager', 'committee_member', 'committee_admin', 'super_admin'];
                        adminRoles.forEach(role => {
                            allActions.addNotification({
                                title: notifTitle,
                                message: notifMessage,
                                type: 'request_message',
                                entityId: requestId
                            }, role, true);
                        });
                    }
                }
            },
            markInfoRequestMessagesAsRead: async (requestId) => {
                const requestRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', requestId);
                const requestDoc = await getDoc(requestRef);
                if (!requestDoc.exists()) return;

                const complaintData = requestDoc.data();
                let needsUpdate = false;
                const updatedMessages = (complaintData.messages || []).map(msg => {
                    if (!msg.readBy?.includes(currentUser.id) && msg.senderId !== currentUser.id) {
                        needsUpdate = true;
                        return { ...msg, readBy: [...(msg.readBy || []), currentUser.id] };
                    }
                    return msg;
                });

                if (needsUpdate) {
                    await updateDoc(requestRef, { messages: updatedMessages });
                }
            },
            updateInfoRequestStatus: async (requestId, status, comment = null) => {
                const reqRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', requestId);
                const requestDoc = await getDoc(reqRef);
                if (requestDoc.exists()) {
                    const requestData = requestDoc.data();
                    const updateData = { status };
                    if (comment) {
                        const updatedMessages = [...(requestData.messages || []), {
                            senderId: currentUser.id,
                            senderName: currentUser.name,
                            text: comment,
                            timestamp: new Date(),
                            type: 'status_update'
                        }];
                        updateData.messages = updatedMessages;
                    }
                    await updateDoc(reqRef, updateData);

                    const request = dbState.infoRequests.find(r => r.id === requestId);
                    if (request) {
                        if (request.requestedFrom !== currentUser.id) {
                            allActions.addNotification({
                                userId: request.requestedFrom,
                                title: `Update on Request: ${request.title}`,
                                message: `Your information request has been updated to \"${status}\" by ${currentUser.name}.`,
                                type: 'request'
                            });
                        }

                        const otherAdminsAndManagers = dbState.users.filter(u =>
                            ['committee_admin', 'manager', 'committee_member'].includes(u.role) && u.id !== currentUser.id
                        );
                        const requestedUser = dbState.users.find(u => u.id === request.requestedFrom);
                        otherAdminsAndManagers.forEach(admin => {
                            allActions.addNotification({
                                userId: admin.id,
                                title: `Info Request Update: #${request.ticketId}`,
                                message: `Request \"${request.title}\" for ${requestedUser?.name || 'a user'} was updated to \"${status}\" by ${currentUser.name}.`,
                                type: 'request_update_admin'
                            });
                        });
                        allActions.addAuditLog('updateInfoRequestStatus', { requestId, newStatus: status, comment });
                    }
                }
            },
            addComplaint: async (complaintData) => {
                const complaintsRef = collection(db, 'artifacts', appId, 'public', 'data', 'complaints');
                const q = query(complaintsRef);
                const snapshot = await getDocs(q);
                const newTicketNumber = snapshot.size + 1;
                const newTicketId = `C-${String(newTicketNumber).padStart(3, '0')}`;
                const newComplaintId = `comp-${Date.now()}`;
            
                let photoUrl = null;
                const { file, ...restOfData } = complaintData;
            
                if (file) {
                    const fileExtension = file.name.split('.').pop();
                    const fileName = `${newComplaintId}.${fileExtension}`;
                    const storageRef = ref(storage, `complaints/${newComplaintId}/${fileName}`);
            
                    await uploadBytes(storageRef, file);
                    photoUrl = await getDownloadURL(storageRef);
                }
            
                const complaintDocRef = doc(db, 'artifacts', appId, 'public', 'data', 'complaints', newComplaintId);
                await setDoc(complaintDocRef, {
                    ...restOfData,
                    id: newComplaintId,
                    ticketId: newTicketId,
                    raisedBy: currentUser.id,
                    date: serverTimestamp(),
                    photo: photoUrl,
                    messages: []
                });

                const notifData = {
                    title: `New Complaint: #${newTicketId}`,
                    message: `A new complaint (${restOfData.category}) has been raised by ${currentUser.name} from unit ${currentUser.unit}.`,
                    type: 'new_complaint',
                    entityId: newComplaintId
                };

                const adminRoles = ['committee_admin', 'super_admin', 'manager', 'committee_member'];
                const usersToNotify = dbState.users.filter(u => adminRoles.includes(u.role));

                const authorIsAdmin = adminRoles.includes(currentUser.role);
                if (!authorIsAdmin) {
                    usersToNotify.push(currentUser);
                }

                const uniqueUsersToNotify = Array.from(new Map(usersToNotify.map(user => [user.id, user])).values());

                const batch = writeBatch(db);
                const actorId = currentUser?.id;

                uniqueUsersToNotify.forEach(user => {
                    const notifRef = doc(collection(db, 'artifacts', appId, 'public', 'data', 'notifications'));
                    batch.set(notifRef, {
                        ...notifData,
                        userId: user.id,
                        timestamp: serverTimestamp(),
                        read: user.id === actorId,
                        actorId,
                    });
                });

                await batch.commit();

                return { success: true, ticketId: newTicketId };
            },
            addComplaintMessage: async (complaintId, messageText) => {
                const complaintRef = doc(db, 'artifacts', appId, 'public', 'data', 'complaints', complaintId);
                const complaintDoc = await getDoc(complaintRef);
                if (complaintDoc.exists()) {
                    const complaintData = complaintDoc.data();
                    const updatedMessages = [...(complaintData.messages || []), {
                        senderId: currentUser.id,
                        senderName: currentUser.name,
                        text: messageText,
                        timestamp: new Date(),
                        readBy: [currentUser.id]
                    }];
                    await updateDoc(complaintRef, { messages: updatedMessages });
                    allActions.addAuditLog('addComplaintMessage', { complaintId, messageText });
            
                    const isUserAdmin = ['manager', 'committee_member', 'committee_admin', 'super_admin'].includes(currentUser.role);
                    const complaintRaiserId = complaintData.raisedBy;
            
                    const notifTitle = `New Message on Complaint #${complaintData.ticketId}`;
                    const notifMessage = `${currentUser.name}: ${messageText}`;
            
                    if (isUserAdmin) {
                        if (complaintRaiserId !== currentUser.id) {
                            const resident = dbState.users.find(u => u.id === complaintRaiserId);
                            const isRecipientAdmin = ['manager', 'committee_member', 'committee_admin', 'super_admin'].includes(resident?.role);
                            allActions.addNotification({
                                userId: complaintRaiserId,
                                title: notifTitle,
                                message: notifMessage,
                                type: 'complaint_message',
                                entityId: complaintId
                            }, null, isRecipientAdmin);
                        }
                    } else {
                        const adminRoles = ['manager', 'committee_member', 'committee_admin', 'super_admin'];
                        adminRoles.forEach(role => {
                            allActions.addNotification({
                                title: notifTitle,
                                message: notifMessage,
                                type: 'complaint_message',
                                entityId: complaintId
                            }, role, true);
                        });
                    }
                }
            },
            markComplaintMessagesAsRead: async (complaintId) => {
                const complaintRef = doc(db, 'artifacts', appId, 'public', 'data', 'complaints', complaintId);
                const complaintDoc = await getDoc(complaintRef);
                if (!complaintDoc.exists()) return;

                const complaintData = complaintDoc.data();
                let needsUpdate = false;
                const updatedMessages = (complaintData.messages || []).map(msg => {
                    if (!msg.readBy?.includes(currentUser.id) && msg.senderId !== currentUser.id) {
                        needsUpdate = true;
                        return { ...msg, readBy: [...(msg.readBy || []), currentUser.id] };
                    }
                    return msg;
                });

                if (needsUpdate) {
                    await updateDoc(complaintRef, { messages: updatedMessages });
                }
            },
            updateComplaintStatus: async (complaintId, status) => {
                const complaintRef = doc(db, 'artifacts', appId, 'public', 'data', 'complaints', complaintId);
                await updateDoc(complaintRef, {
                    status,
                    statusUpdatedBy: currentUser.id,
                    statusUpdatedAt: serverTimestamp()
                });

                const complaint = dbState.complaints.find(c => c.id === complaintId);
                if (complaint) {
                    if (complaint.raisedBy !== currentUser.id) {
                        allActions.addNotification({
                            userId: complaint.raisedBy,
                            title: `Complaint Status Updated: #${complaint.ticketId}`,
                            message: `Your complaint (${complaint.category}) has been updated to \"${status}\" by ${currentUser.name}.`,
                            type: 'complaint_update',
                            entityId: complaintId,
                            priority: complaint.priority
                        });
                    }

                    const otherAdminsAndManagers = dbState.users.filter(u =>
                        ['committee_admin', 'manager', 'committee_member', 'super_admin'].includes(u.role) &&
                        u.id !== currentUser.id &&
                        u.id !== complaint.raisedBy
                    );

                    otherAdminsAndManagers.forEach(admin => {
                        const raiserName = dbState.users.find(u => u.id === complaint.raisedBy)?.name || 'a user';
                        allActions.addNotification({
                            userId: admin.id,
                            title: `Update for Complaint #${complaint.ticketId}`,
                            message: `Complaint for ${raiserName} was updated to \"${status}\" by ${currentUser.name}.`,
                            type: 'complaint_update_admin',
                            entityId: complaintId,
                            priority: complaint.priority
                        });
                    });

                    allActions.addAuditLog('updateComplaintStatus', { complaintId, newStatus: status });
                }
            },
            addNotice: async (noticeData) => {
                const { file, title, ...restOfData } = noticeData;
                const newNoticeId = `notice-${Date.now()}`;
                
                let documentUrl = null;
                let documentName = null;

                if (file) {
                    const isTempFile = file.name.startsWith('TEMP_UPLOAD_');
                    const extension = file.name.split('.').pop();
                    
                    if (isTempFile) {
                        const date = new Date().toISOString().slice(0, 10);
                        const safeTitle = title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 20);
                        documentName = `Notice_${safeTitle}_${date}.${extension}`;
                    } else {
                        documentName = file.name;
                    }

                    const storageRef = ref(storage, `notices/${newNoticeId}/${documentName}`);
                    await uploadBytes(storageRef, file);
                    documentUrl = await getDownloadURL(storageRef);
                }

                const noticePayload = { 
                    title,
                    ...restOfData, 
                    id: newNoticeId, 
                    author: currentUser.id, 
                    date: new Date().toISOString().slice(0, 10),
                    documentUrl,
                    documentName 
                };

                const noticeRef = doc(db, 'artifacts', appId, 'public', 'data', 'notices', newNoticeId);
                await setDoc(noticeRef, noticePayload);

                const residents = dbState.users.filter(u => u.role === 'resident' || u.type === 'tenant');
                const promises = residents.map(resident => allActions.addNotification({
                    userId: resident.id,
                    title: `New Notice: ${title}`,
                    message: restOfData.content.substring(0, 50) + '...',
                    type: 'notice'
                }));
                await Promise.all(promises);
            },
            deleteNotice: async (noticeId) => {
                const noticeRef = doc(db, 'artifacts', appId, 'public', 'data', 'notices', noticeId);
                await deleteDoc(noticeRef);
            },
            addVendor: async (vendorData) => {
                const newVendorId = `vendor-${Date.now()}`;
                const vendorRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendors', newVendorId);
                await setDoc(vendorRef, { ...vendorData, id: newVendorId });
            },
            updateVendor: async (vendorData) => {
                const vendorRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendors', vendorData.id);
                await updateDoc(vendorRef, vendorData);
            },
            deleteVendor: async (vendorId) => {
                const vendorRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendors', vendorId);
                await deleteDoc(vendorRef);
            },
            addBulkInfoRequest: async (requestData, recipientIds) => {
                const batch = writeBatch(db);
                recipientIds.forEach(userId => {
                    const newReqId = `req-${Date.now()}-${userId}`;
                    const reqRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', newReqId);
                    batch.set(reqRef, { ...requestData, id: newReqId, requestedFrom: userId, requestedBy: currentUser.id, requestDate: serverTimestamp(), status: 'Pending', document: null, messages: [] });
                });
                await batch.commit();
                allActions.addAuditLog('addBulkInfoRequest', { title: requestData.title, recipientCount: recipientIds.length });
            },
            submitInfoRequest: async (requestId, file) => {
                let documentUrl = null;
                try {
                    if (file) {
                        const storageRef = ref(storage, `info_requests/${requestId}/${file.name}`);
                        await uploadBytes(storageRef, file);
                        documentUrl = await getDownloadURL(storageRef);
                    }
                    const reqRef = doc(db, 'artifacts', appId, 'public', 'data', 'infoRequests', requestId);
                    await updateDoc(reqRef, { document: documentUrl, status: 'Submitted', responseDate: serverTimestamp() });

                    const submittedRequest = dbState.infoRequests.find(r => r.id === requestId);
                    if (submittedRequest) {
                        const isResubmission = !!submittedRequest.document;
                        const requesterAdmin = dbState.users.find(u => u.id === submittedRequest.requestedBy);
                        const requesterName = requesterAdmin ? requesterAdmin.name : 'the society office';
                        const title = isResubmission ? `Info Re-Submitted: ${submittedRequest.title}` : `Info Submitted: ${submittedRequest.title}`;
                        const message = `${currentUser.name} (${currentUser.unit}) has submitted the documents for request raised by ${requesterName}.`;
                        const notifData = { title, message, type: 'info_request_submitted' };
                        allActions.addNotification(notifData, 'committee_admin');
                        allActions.addNotification(notifData, 'manager');
                        allActions.addNotification(notifData, 'committee_member');
                    }
                    return { success: true };
                } catch (error) {
                    console.error("Error submitting info request:", error);
                    return { success: false, message: error.message };
                }
            },
            updateDueStatus: async (dueId, status) => {
                const dueRef = doc(db, 'artifacts', appId, 'public', 'data', 'dues', dueId);
                await updateDoc(dueRef, { status });
            },
            addCustomField: async (fieldData) => {
                const newFieldId = `cf-${Date.now()}`;
                const fieldRef = doc(db, 'artifacts', appId, 'public', 'data', 'customResidentFields', newFieldId);
                await setDoc(fieldRef, { ...fieldData, id: newFieldId, type: fieldData.type || 'text' });
            },
            deleteCustomField: async (fieldId) => {
                const fieldRef = doc(db, 'artifacts', appId, 'public', 'data', 'customResidentFields', fieldId);
                await deleteDoc(fieldRef);
            },
            addCustomVendorField: async (fieldData) => {
                const newFieldId = `vcf-${Date.now()}`;
                const fieldRef = doc(db, 'artifacts', appId, 'public', 'data', 'customVendorFields', newFieldId);
                await setDoc(fieldRef, { ...fieldData, id: newFieldId });
            },
            deleteCustomVendorField: async (fieldId) => {
                const fieldRef = doc(db, 'artifacts', appId, 'public', 'data', 'customVendorFields', fieldId);
                await deleteDoc(fieldRef);
            },
            addVendorExpense: async (vendorId, monthYear, amount) => {
                const vendorRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendors', vendorId);
                const vendorDoc = await getDoc(vendorRef);
                if (vendorDoc.exists()) {
                    const currentExpenses = vendorDoc.data().expenses || [];
                    const updatedExpenses = [...currentExpenses, { monthYear, amount }];
                    await updateDoc(vendorRef, { expenses: updatedExpenses });
                }
            },
            deleteVendorExpense: async (vendorId, monthYear) => {
                const vendorRef = doc(db, 'artifacts', appId, 'public', 'data', 'vendors', vendorId);
                const vendorDoc = await getDoc(vendorRef);
                if (vendorDoc.exists()) {
                    const currentExpenses = vendorDoc.data().expenses || [];
                    const updatedExpenses = currentExpenses.filter(exp => exp.monthYear !== monthYear);
                    await updateDoc(vendorRef, { expenses: updatedExpenses });
                }
            },
            createTask: async (itemData) => {
                const newItemId = `task-${Date.now()}`;
                const itemRef = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', newItemId);
                
                let dataToSave = { ...itemData, id: newItemId, documents: [] };
                
                if (itemData.type === 'bill' && itemData.file) {
                    const file = itemData.file;
                    const storageRef = ref(storage, `bills/${newItemId}/initial_${file.name}`);
                    await uploadBytes(storageRef, file);
                    const documentUrl = await getDownloadURL(storageRef);
                    dataToSave.documents.push({ label: 'Initial', url: documentUrl });
                }
                
                delete dataToSave.file;

                await setDoc(itemRef, dataToSave);

                const notifType = itemData.type === 'bill' ? 'bill' : 'task';
                const title = itemData.type === 'bill' ? `New Bill: ${itemData.vendorName}` : `New Task: ${itemData.title}`;
                const message = itemData.type === 'bill' ? `A new bill for ${itemData.amount} has been submitted.` : `A new task has been created and is ready for review.`

                allActions.addNotification({ title, message, type: notifType }, 'committee_admin');
                allActions.addNotification({ title, message, type: notifType }, 'manager');
                allActions.addNotification({ title, message, type: notifType }, 'committee_member');
                allActions.addNotification({ title, message, type: notifType }, 'super_admin');
                
                const logDetails = itemData.type === 'bill' 
                    ? { vendor: itemData.vendorName, amount: itemData.amount }
                    : { title: itemData.title, assignedTo: itemData.assignedTo };
                    
                allActions.addAuditLog('createItem', logDetails);
            },
            updateTask: async (itemData) => {
                const itemRef = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', itemData.id);
                
                let dataToUpdate = { ...itemData };
                let existingDocuments = itemData.documents || [];

                if (itemData.file) {
                    const file = itemData.file;
                    const storageRef = ref(storage, `bills/${itemData.id}/initial_${file.name}`);
                    await uploadBytes(storageRef, file);
                    const documentUrl = await getDownloadURL(storageRef);
                    
                    const otherDocs = existingDocuments.filter(doc => doc.label !== 'Initial');
                    dataToUpdate.documents = [...otherDocs, { label: 'Initial', url: documentUrl }];
                }

                if (itemData.approvalData) {
                    const { file, statusLabel, comment, user } = itemData.approvalData;
                    if (file) {
                        const storageRef = ref(storage, `bills/${itemData.id}/${statusLabel}_${file.name}`);
                        await uploadBytes(storageRef, file);
                        const documentUrl = await getDownloadURL(storageRef);
                        
                        const otherDocs = dataToUpdate.documents.filter(doc => doc.label !== statusLabel);
                        dataToUpdate.documents = [...otherDocs, { label: statusLabel, url: documentUrl }];
                    }
                    dataToUpdate.approvalComment = comment;
                    dataToUpdate.approvedBy = user;
                }

                delete dataToUpdate.file;
                delete dataToUpdate.approvalData;

                await updateDoc(itemRef, dataToUpdate);

                const notifType = itemData.type === 'bill' ? 'bill_update' : 'task_update';
                const title = itemData.type === 'bill' ? `Bill Updated: ${itemData.vendorName}` : `Task Updated: ${itemData.title}`;
                const message = `The status of the ${itemData.type} has been updated to \"${itemData.status}\"."`;

                allActions.addNotification({ title, message, type: notifType }, 'committee_admin');
                allActions.addNotification({ title, message, type: notifType }, 'manager');
                allActions.addNotification({ title, message, type: notifType }, 'committee_member');
                allActions.addNotification({ title, message, type: notifType }, 'super_admin');

                const logDetails = itemData.type === 'bill' 
                    ? { vendor: itemData.vendorName, amount: itemData.amount, status: itemData.status }
                    : { title: itemData.title, status: itemData.status };

                allActions.addAuditLog('updateItem', logDetails);
            },
            deleteTask: async (taskId) => {
                const taskRef = doc(db, 'artifacts', appId, 'public', 'data', 'tasks', taskId);
                await deleteDoc(taskRef);
                allActions.addAuditLog('deleteTask', { taskId });
            },
            updateUser: async (userId, updatedData) => {
                try {
                    const userRef = doc(db, 'artifacts', appId, 'public', 'data', 'users', userId);
                    await updateDoc(userRef, updatedData);
                } catch (error) {
                    console.error("Error updating user profile:", error);
                }
            },
            updateDashboardBanner: async (bannerData) => {
                const bannerPayload = { ...bannerData };
                const { imageFile } = bannerPayload;
            
                // Remove the local-only file object before saving to Firestore
                delete bannerPayload.imageFile;
            
                if (imageFile instanceof File) {
                    const storageRef = ref(storage, `banner_images/${bannerData.id}/${imageFile.name}`);
                    await uploadBytes(storageRef, imageFile);
                    const imageUrl = await getDownloadURL(storageRef);
                    bannerPayload.context = imageUrl;
                    bannerPayload.contextType = 'image'; // Ensure contextType is set
                }
            
                const bannerRef = doc(db, 'artifacts', appId, 'public', 'data', 'dashboardBanner', String(bannerPayload.id));
                await setDoc(bannerRef, bannerPayload, { merge: true });
            
                if (bannerPayload.id === 'settings') {
                    allActions.addAuditLog('updateDashboardBannerSettings', {
                        rotationSpeed: bannerPayload.rotationSpeed,
                    });
                } else {
                    allActions.addAuditLog('updateDashboardBanner', {
                        bannerId: bannerPayload.id,
                        active: bannerPayload.active,
                        chatEnabled: bannerPayload.chatEnabled,
                        text: bannerPayload.smallText,
                    });
                }
            },
            deleteBanner: async (bannerId) => {
                const batch = writeBatch(db);
                const bannerRef = doc(db, 'artifacts', appId, 'public', 'data', 'dashboardBanner', String(bannerId));
                batch.delete(bannerRef);
                const chatMessagesQuery = query(
                    collection(db, 'artifacts', appId, 'public', 'data', 'bannerChatMessages'),
                    where('bannerId', '==', bannerId)
                );
                const chatMessagesSnapshot = await getDocs(chatMessagesQuery);
                chatMessagesSnapshot.forEach(doc => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
                allActions.addAuditLog('deleteDashboardBanner', {
                    bannerId: bannerId,
                });
            },
            addBannerChatMessage: async (bannerId, messageText) => {
                const messagesRef = collection(db, 'artifacts', appId, 'public', 'data', 'bannerChatMessages');
                await addDoc(messagesRef, {
                    bannerId,
                    message: messageText,
                    senderId: currentUser.id,
                    senderName: currentUser.name,
                    senderUnit: currentUser.unit,
                    timestamp: serverTimestamp(),
                });
            },
            loadBannerChatMessages: async (bannerId) => {
                const q = query(
                    collection(db, 'artifacts', appId, 'public', 'data', 'bannerChatMessages'),
                    where('bannerId', '==', bannerId),
                    orderBy('timestamp', 'asc')
                );
                const snapshot = await getDocs(q);
                const messages = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
                setDbState(prev => ({ ...prev, bannerChatMessages: messages }));
            },
            updateCommunityInfo: async (info) => {
                const infoRef = doc(db, 'artifacts', appId, 'public', 'data', 'communityInfo', 'details');
                await setDoc(infoRef, info, { merge: true });
                allActions.addAuditLog('updateCommunityInfo', { info });
            },
        };

        if (import.meta.env.VITE_USE_MOCK_DB === 'true') {
            allActions.login = async (mobile, otp) => {
                if (otp !== '123456') {
                    return false;
                }
    
                const userInMockDb = initialDb.users.find(u => u.phone === mobile);
                if (userInMockDb) {
                    const userWithLastLogin = {
                        ...userInMockDb,
                        lastLogin: {
                            seconds: Math.floor(Date.now() / 1000),
                            nanoseconds: 0
                        }
                    };
                    setCurrentUser(userWithLastLogin);
                    if (userWithLastLogin.role === 'super_admin') {
                        setRealUser(userWithLastLogin);
                    }
                    return true;
                }
                return false;
            };
        }

        return allActions;

    }, [currentUser, db]);

    const contextValue = useMemo(() => ({ 
        db: dbState, 
        isAuthenticated: !!currentUser, 
        currentUser, 
        realUser, 
        activeView, 
        setActiveView, 
        activeBannerId,
        setActiveBannerId,
        actions, 
        isSidebarOpen, 
        setIsSidebarOpen, 
        complaintFilter, 
        setComplaintFilter, 
        requestFilter, 
        setRequestFilter, 
        directoryView, 
        setDirectoryView, 
        isLoading, 
        initialAction, 
        setInitialAction, 
        tutorialStep, 
        triggerTutorial,
        advanceTutorial,
        finishTutorial,
        imageCache,
        setImageCache,
        expenseReportDate,
        setExpenseReportDate,
    }), [
        dbState, 
        currentUser, 
        realUser, 
        activeView, 
        activeBannerId,
        actions, 
        isSidebarOpen, 
        complaintFilter, 
        requestFilter, 
        directoryView, 
        isLoading, 
        initialAction, 
        tutorialStep,
        triggerTutorial,
        advanceTutorial,
        finishTutorial,
        imageCache,
        expenseReportDate,
    ]);

    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && currentUser && actions.refreshAppData) {
                actions.refreshAppData();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [currentUser, actions]);

    return (
        <AppContext.Provider value={contextValue}>
            {children}
        </AppContext.Provider>
    );
};
