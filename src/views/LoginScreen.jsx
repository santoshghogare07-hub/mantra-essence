
import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import { initialDb } from '../initialData';

const LoginScreen = () => {
    const { actions } = useContext(AppContext);
    const [mobile, setMobile] = useState('');
    const [otp, setOtp] = useState('');
    const [isOtpSent, setIsOtpSent] = useState(false);
    const [isLiveFlow, setIsLiveFlow] = useState(false); // To track if we are in the live OTP flow
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleMobileChange = (e) => {
        const value = e.target.value.replace(/[^0-9]/g, ''); // Allow only numbers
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

        const userInMockDb = initialDb.users.some(u => u.phone === mobile);

        if (userInMockDb) {
            setIsLiveFlow(false);
            setIsOtpSent(true);
        } else {
            setIsLiveFlow(true);
            const response = await actions.sendFirebaseOtp(mobile, 'recaptcha-container');
            if (response.success) {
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
            const response = await actions.verifyFirebaseOtp(otp);
            if (!response.success) {
                setError(response.message || 'Login failed. Please check your OTP.');
            }
        } else {
            const success = await actions.login(mobile, otp);
            if (!success) {
                setError('Login failed. Please check your mobile number and OTP.');
            }
        }
        setLoading(false);
    };
    
    return (
        <div className="min-h-screen w-screen flex items-center justify-center bg-gray-100 p-4">
            {/* Full-screen loader overlay */}
            {loading && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="h-12 w-12 animate-[spin_2s_linear_infinite] rounded-full border-4 border-t-blue-600 border-r-green-500 border-b-yellow-500 border-l-pink-500"></div>
                </div>
            )}
            <div className="w-full max-w-sm">
                <div id="recaptcha-container" className="my-2"></div>
                <form onSubmit={isOtpSent ? handleLogin : handleSendOtp} className="bg-white shadow-xl rounded-lg px-6 sm:px-8 pt-6 pb-8 mb-4">
                    <div className="mb-6 text-center">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Mantra Essence A Wing</h1>
                        <p className="text-gray-500 mt-1">Society Management</p>
                    </div>
                    
                    {!isOtpSent ? (
                        <>
                            <div className="mb-4">
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="mobile">Mobile Number</label>
                                <div className="flex items-center border rounded-md shadow-sm">
                                    <span className="bg-blue-600 text-white font-bold py-2 px-3 rounded-l-md">+91</span>
                                    <input
                                        className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none"
                                        id="mobile"
                                        type="tel"
                                        placeholder="9011001109"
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
                                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-md focus:outline-none focus:shadow-outline" type="submit" disabled={loading}>
                                    {loading ? 'Sending OTP...' : 'Send OTP'}
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="mb-4">
                                <p className="text-sm text-gray-600 mb-2">OTP sent to **+91{mobile}**.</p>
                                <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="otp">Enter OTP</label>
                                <input
                                    className="shadow appearance-none border rounded-md w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                                    id="otp"
                                    type="tel"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength="6"
                                    placeholder={isLiveFlow ? "Enter OTP from SMS" : "Enter OTP (123456)"}
                                    value={otp}
                                    onChange={handleOtpChange}
                                    required
                                    disabled={loading}
                                />
                            </div>
                            {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
                            <div className="flex items-center justify-between">
                                <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-md focus:outline-none focus:shadow-outline" type="submit" disabled={loading}>
                                    {loading ? 'Verifying...' : 'Verify OTP & Login'}
                                </button>
                            </div>
                            <div className="mt-4 text-center">
                                <button type="button" onClick={() => setIsOtpSent(false)} className="text-sm text-blue-600 hover:underline" disabled={loading}>Change Number</button>
                            </div>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
};

export default LoginScreen;
