import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import { initialDb } from '../initialData'; // Re-importing initialDb
import { WrenchIcon, BellIcon, FileTextIcon, UsersIcon } from '../icons.jsx';

const useMockDb = import.meta.env.VITE_USE_MOCK_DB === 'true';

const FeatureCard = ({ icon, title, description }) => (
    <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300">
        <div className="flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 text-blue-600 mx-auto mb-4">
            {icon}
        </div>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-gray-600 text-sm">{description}</p>
    </div>
);

const LandingPage = () => {
    const { actions } = useContext(AppContext);
    const [mobile, setMobile] = useState('');
    const [otp, setOtp] = useState('');
    const [isOtpSent, setIsOtpSent] = useState(false);
    const [isLiveFlow, setIsLiveFlow] = useState(true); // Default to live flow
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [confirmationResult, setConfirmationResult] = useState(null);

    const handleMobileChange = (e) => {
        const value = e.target.value.replace(/[^0-9]/g, '');
        if (value.length <= 10) {
            setMobile(value);
        }
    };

    const handleOtpChange = (e) => {
        const value = e.target.value.replace(/[^0-9]/g, '');
        if (value.length <= 6) {
            setOtp(value);
        }
    };

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (mobile.length !== 10) {
            setError("Please enter a valid 10-digit mobile number.");
            setLoading(false);
            return;
        }

        const userInMockDb = useMockDb && initialDb.users.some(u => u.phone === mobile);

        if (userInMockDb) {
            setIsLiveFlow(false);
            setIsOtpSent(true);
        } else {
            setIsLiveFlow(true);
            const response = await actions.sendFirebaseOtp(mobile, 'recaptcha-container');
            if (response.success) {
                setConfirmationResult(response.confirmationResult);
                setIsOtpSent(true);
            } else {
                setError(response.message || 'Failed to send OTP. Please try again.');
            }
        }
        setLoading(false);
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        if (isLiveFlow) {
            if (!confirmationResult) {
                setError("Cannot verify OTP. Please try sending the OTP again.");
                setLoading(false);
                return;
            }
            const response = await actions.verifyFirebaseOtp(otp, confirmationResult);
            if (!response.success) {
                setError(response.message || 'Login failed. Please check your OTP.');
            }
        } else if (useMockDb && actions.login) {
            const success = await actions.login(mobile, otp);
            if (!success) {
                setError('Login failed. Please check your mobile number and OTP.');
            }
        } else {
             setError('An unexpected error occurred. Mock login is not available in this build.');
        }
        setLoading(false);
    };

    const handleChangeNumber = () => {
        setIsOtpSent(false);
        setOtp('');
        setError('');
        setConfirmationResult(null);
    };

    const LoginForm = (
        <div className="w-full max-w-sm mx-auto">
            <div id="recaptcha-container" className="my-2"></div>
            <form onSubmit={isOtpSent ? handleLogin : handleSendOtp} className="bg-white/60 backdrop-blur-lg shadow-2xl rounded-2xl px-6 sm:px-8 pt-6 pb-8">
                <div className="mb-6 text-center">
                    <h2 className="text-2xl font-bold text-gray-800">Mantra Essence A Wing</h2>
                    <p className="text-gray-500 mt-1">Society Management Portal</p>
                </div>

                {!isOtpSent ? (
                    <>
                        <div className="mb-4">
                            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="mobile">Mobile Number</label>
                            <div className="flex items-center border border-gray-300 rounded-md shadow-sm overflow-hidden">
                                <span className="bg-gray-100 text-gray-600 font-bold py-2 px-3 border-r border-gray-300">+91</span>
                                <input
                                    className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none"
                                    id="mobile"
                                    type="tel"
                                    placeholder="Enter your mobile number"
                                    value={mobile}
                                    onChange={handleMobileChange}
                                    maxLength="10"
                                    required
                                    disabled={loading}
                                />
                            </div>
                        </div>
                        {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
                        <div className="flex items-center justify-between">
                            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-md focus:outline-none focus:shadow-outline transition-colors" type="submit" disabled={loading}>
                                {loading ? 'Sending OTP...' : 'Send OTP'}
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="mb-4">
                            <p className="text-sm text-gray-600 mb-2">OTP sent to <strong>+91{mobile}</strong>.</p>
                            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="otp">Enter OTP</label>
                            <input
                                className="shadow-sm appearance-none border rounded-md w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                id="otp"
                                type="tel"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength="6"
                                placeholder={isLiveFlow ? "Enter 6-digit OTP" : (useMockDb ? "Enter OTP (123456)" : "Enter OTP")}
                                value={otp}
                                onChange={handleOtpChange}
                                required
                                disabled={loading}
                            />
                        </div>
                        {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
                        <div className="flex items-center justify-between">
                            <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-md focus:outline-none focus:shadow-outline transition-colors" type="submit" disabled={loading}>
                                {loading ? 'Verifying...' : 'Verify OTP and Login'}
                            </button>
                        </div>
                        <div className="mt-4 text-center">
                            <button type="button" onClick={handleChangeNumber} className="text-sm text-blue-600 hover:underline" disabled={loading}>Change Number</button>
                        </div>
                    </>
                )}
            </form>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
            {loading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="h-12 w-12 animate-[spin_2s_linear_infinite] rounded-full border-4 border-t-blue-600 border-r-green-500 border-b-yellow-500 border-l-pink-500"></div>
                </div>
            )}

            {/* Hero Section */}
            <section className="relative lg:min-h-screen flex items-center justify-center p-4 pt-16 pb-24 sm:p-8 lg:py-0 bg-gradient-to-br from-cyan-50 via-blue-100 to-purple-100">
                <div className="container mx-auto grid lg:grid-cols-2 gap-12 items-center">
                    {/* Left Column: Messaging */}
                    <div className="text-center lg:text-left animate-fade-in-down">
                        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-800 leading-tight">
                            Effortless Living,
                            <br />
                            <span className="text-blue-600">Connected Community.</span>
                        </h1>
                        <p className="mt-6 text-base sm:text-lg text-gray-600 max-w-xl mx-auto lg:mx-0">
                            Welcome to the official portal for Mantra Essence A Wing. Your one-stop solution for managing complaints, receiving notices, and connecting with the society.
                        </p>
                    </div>

                    {/* Right Column: Login Form */}
                    <div className="animate-fade-in-down" style={{ animationDelay: '0.2s' }}>
                        {LoginForm}
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-16 sm:py-24 bg-white relative z-10">
                <div className="container mx-auto px-4 text-center">
                    <h2 className="text-3xl sm:text-4xl font-bold mb-4">A Simpler Way to Manage Society Life</h2>
                    <p className="text-gray-600 mb-12 max-w-2xl mx-auto">Our portal provides all the tools you need for a seamless community experience, right at your fingertips.</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                        <FeatureCard
                            icon={<WrenchIcon />}
                            title="Raise & Track Complaints"
                            description="Report issues instantly and monitor their status from open to resolved, ensuring timely action."
                        />
                        <FeatureCard
                            icon={<BellIcon />}
                            title="Stay Informed"
                            description="Receive important notices, event updates, and communications directly from the committee."
                        />
                        <FeatureCard
                            icon={<FileTextIcon />}
                            title="Document Requests"
                            description="Easily manage and respond to information requests from the society office in a secure manner."
                        />
                        <FeatureCard
                            icon={<UsersIcon />}
                            title="Community Directory"
                            description="Access a secure, up-to-date directory of residents and committee members."
                        />
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="bg-gray-800 text-white py-8">
                <div className="container mx-auto text-center text-sm">
                    <p>© {new Date().getFullYear()} Mantra Essence A Wing | All Rights Reserved</p>
                    <p className="mt-2 text-gray-400">For assistance, please contact the society office.</p>
                    <p className="mt-3 text-gray-400">Designed and Developed by Santosh Ghogare</p>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;