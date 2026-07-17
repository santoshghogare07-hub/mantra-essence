import React, { useContext } from 'react';
import { AppProvider, AppContext } from './AppContext';
import AppLayout from './AppLayout';
import LandingPage from './views/LandingPage';

const FullScreenLoader = () => (
    <div className="fixed inset-0 bg-gray-100 flex items-center justify-center z-50">
        <p className="text-lg font-semibold text-gray-700">Application Loading...</p>
    </div>
);

const AuthWrapper = () => {
    const { isLoading, currentUser } = useContext(AppContext);

    if (isLoading) {
        return <FullScreenLoader />;
    }

    return currentUser ? <AppLayout /> : <LandingPage />;
}

export default function App() {
  return (
    <AppProvider>
        <AuthWrapper />
    </AppProvider>
  );
}
