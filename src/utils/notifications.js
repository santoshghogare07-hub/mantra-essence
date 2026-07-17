/**
 * Checks if the app is running inside a Kodular WebView.
 * @returns {boolean}
 */
const isWebView = () => {
    return window.AppInventor && typeof window.AppInventor.setWebViewString === 'function';
};

/**
 * Sends a notification payload to the Kodular native app.
 * The payload is a stringified JSON with an id, title, and body.
 *
 * @param {{id: string, title: string, body: string}} payload
 */
export const sendNotification = (payload) => {
    if (!isWebView()) {
        return;
    }

    try {
        const message = JSON.stringify(payload);
        window.AppInventor.setWebViewString(message);
    } catch (error) {
        console.error("Failed to send notification to native app:", error);
    }
};