import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Lock, Mail, User, Phone, GraduationCap, KeyRound, ShieldCheck, ArrowLeft } from 'lucide-react';
import { AppLogo, APP_NAME } from './AppLogo';
import { MASTER_ADMIN_EMAIL } from '../services/firebaseService';

type AuthMode = 'login' | 'register' | 'admin-login' | 'reset-admin' | 'reset-student';

export const AuthScreen: React.FC = () => {
  const { loginUser, registerUser, resetAdminPassword, changeStudentPassword, showToast } = useApp();
  const [authMode, setAuthMode] = useState<AuthMode>('login');

  // Student Login
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Student Registration
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regClass, setRegClass] = useState('Class 12 - Science (PCM/PCB)');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Master Admin Login
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Strict Password Reset (Old + New + Confirm)
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const clearResetFields = () => {
    setResetIdentifier('');
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !loginPassword) {
      showToast('Please enter Email or Phone Number and Password.', 'error');
      return;
    }
    loginUser(identifier, loginPassword, 'student');
  };

  const handleStudentRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    if (!/^\d{10}$/.test(regPhone.replace(/\D/g, ''))) {
      showToast('Phone number must be exactly 10 digits.', 'error');
      return;
    }
    if (regPassword.length < 4) {
      showToast('Password must be at least 4 characters.', 'error');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      showToast('Passwords do not match!', 'error');
      return;
    }

    const ok = registerUser(regName, regEmail, regPhone, regPassword, regClass);
    if (ok) {
      // Redirect strictly to the Student Login screen
      setIdentifier(regEmail.trim().toLowerCase());
      setLoginPassword('');
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegPassword('');
      setRegConfirmPassword('');
      setAuthMode('login');
    }
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminEmail.trim() || !adminPassword) {
      showToast('Access Denied! Invalid Admin Email or Password.', 'error');
      return;
    }
    loginUser(adminEmail, adminPassword, 'admin');
  };

  const handleStrictAdminReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmNewPassword) {
      showToast('All 3 password fields are required.', 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('New Password and Confirm Password do not match.', 'error');
      return;
    }
    const ok = resetAdminPassword(oldPassword, newPassword);
    if (ok) {
      clearResetFields();
      setAdminPassword('');
      setAuthMode('admin-login');
    }
  };

  const handleStrictStudentReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetIdentifier.trim() || !oldPassword || !newPassword || !confirmNewPassword) {
      showToast('Email/Phone and all 3 password fields are required.', 'error');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      showToast('New Password and Confirm Password do not match.', 'error');
      return;
    }
    const ok = changeStudentPassword(oldPassword, newPassword, resetIdentifier);
    if (ok) {
      clearResetFields();
      setAuthMode('login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 bg-gradient-to-b from-[#060f24] via-slate-950 to-slate-950 text-slate-100">
      <div className="w-full max-w-md bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-5">

        {/* Permanent Fixed Branding & Logo */}
        <div className="flex flex-col items-center text-center">
          <AppLogo className="w-20 h-20 border-2 border-amber-400/50 shadow-xl mb-3" />
          <h1 className="text-lg sm:text-xl font-black text-amber-100 tracking-tight">{APP_NAME}</h1>
          <p className="text-xs text-slate-400 mt-0.5">Official Class 12 Board Exam Portal</p>
        </div>

        {/* 3 Entry Toggles */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800/80 rounded-2xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setAuthMode('login')}
            className={`py-2.5 rounded-xl transition-all ${
              authMode === 'login' || authMode === 'reset-student'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Student Login
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('register')}
            className={`py-2.5 rounded-xl transition-all ${
              authMode === 'register'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => setAuthMode('admin-login')}
            className={`py-2.5 rounded-xl transition-all ${
              authMode === 'admin-login' || authMode === 'reset-admin'
                ? 'bg-amber-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Master Admin
          </button>
        </div>

        {/* 1. STUDENT LOGIN */}
        {authMode === 'login' && (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold text-white">Student Sign In</h2>
              <p className="text-xs text-slate-400 mt-0.5">Sign in with your Email or 10-digit Phone Number</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email or Phone Number</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Email or 10-digit phone"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <button
                type="button"
                onClick={() => { clearResetFields(); setAuthMode('reset-student'); }}
                className="text-indigo-400 hover:underline font-medium"
              >
                Change / Reset Password
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className="text-slate-400 hover:text-white"
              >
                New student? Register
              </button>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all text-sm"
            >
              Sign In to {APP_NAME}
            </button>
          </form>
        )}

        {/* 2. STUDENT REGISTRATION */}
        {authMode === 'register' && (
          <form onSubmit={handleStudentRegister} className="space-y-3">
            <div className="text-center">
              <h2 className="text-base font-bold text-white">Create Student Account</h2>
              <p className="text-xs text-slate-400 mt-0.5">Register once, then sign in on the Login screen</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Enter your full name"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">10-Digit Phone Number</label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={regPhone}
                  onChange={e => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Select Class / Course</label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <select
                  value={regClass}
                  onChange={e => setRegClass(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 appearance-none"
                >
                  <option value="Class 12 - Science (PCM/PCB)">Class 12 - Science (PCM/PCB)</option>
                  <option value="Class 12 - Commerce">Class 12 - Commerce</option>
                  <option value="Class 12 - Arts / Humanities">Class 12 - Arts / Humanities</option>
                  <option value="JEE / NEET Aspirant">JEE / NEET Aspirant</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  placeholder="Create password"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  placeholder="Confirm password"
                  value={regConfirmPassword}
                  onChange={e => setRegConfirmPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all text-sm mt-2"
            >
              Register Account
            </button>
          </form>
        )}

        {/* 3. MASTER ADMIN LOGIN (Direct Email + PIN ONLY, NO Google Sign-In popup) */}
        {authMode === 'admin-login' && (
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
                <ShieldCheck className="w-4 h-4" /> Direct Admin Access
              </div>
              <h2 className="text-base font-bold text-white">Master Admin Login</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Master Admin Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder={MASTER_ADMIN_EMAIL}
                  value={adminEmail}
                  onChange={e => setAdminEmail(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Master Admin Password / PIN</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  required
                  placeholder="Enter Master Admin Password / PIN"
                  value={adminPassword}
                  onChange={e => setAdminPassword(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end text-xs">
              <button
                type="button"
                onClick={() => { clearResetFields(); setAuthMode('reset-admin'); }}
                className="text-amber-400 hover:underline font-semibold"
              >
                Reset Master Admin Password
              </button>
            </div>

            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl shadow-lg transition-all text-sm"
            >
              Login as Master Admin
            </button>
          </form>
        )}

        {/* STRICT STUDENT PASSWORD RESET (Old Password Required) */}
        {authMode === 'reset-student' && (
          <form onSubmit={handleStrictStudentReset} className="space-y-3">
            <div className="text-center">
              <div className="inline-flex p-2 rounded-2xl bg-indigo-500/15 text-indigo-400 mb-1">
                <KeyRound className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-white">Reset Student Password</h2>
              <p className="text-[11px] text-slate-400">Your current (old) password is required to set a new one</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Email or Phone Number</label>
              <input
                type="text"
                required
                placeholder="Registered email or phone"
                value={resetIdentifier}
                onChange={e => setResetIdentifier(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Old / Current Password</label>
              <input
                type="password"
                required
                placeholder="Enter current password"
                value={oldPassword}
                onChange={e => setOldPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">New Password</label>
              <input
                type="password"
                required
                placeholder="Enter new password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Confirm / Re-enter New Password</label>
              <input
                type="password"
                required
                placeholder="Re-enter new password"
                value={confirmNewPassword}
                onChange={e => setConfirmNewPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow-lg text-sm"
            >
              Verify Old & Update Password
            </button>

            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className="w-full py-1.5 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Student Login
            </button>
          </form>
        )}

        {/* STRICT MASTER ADMIN PASSWORD RESET (Old Password Required) */}
        {authMode === 'reset-admin' && (
          <form onSubmit={handleStrictAdminReset} className="space-y-3">
            <div className="text-center">
              <div className="inline-flex p-2 rounded-2xl bg-amber-500/15 text-amber-400 mb-1">
                <KeyRound className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-amber-200">Reset Master Admin Password</h2>
              <p className="text-[11px] text-slate-400">Old Master Admin Password / PIN must match exactly</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Old / Current Password / PIN</label>
              <input
                type="password"
                required
                placeholder="Enter current Master Admin password"
                value={oldPassword}
                onChange={e => setOldPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">New Password / PIN</label>
              <input
                type="password"
                required
                placeholder="Enter new password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Confirm / Re-enter New Password</label>
              <input
                type="password"
                required
                placeholder="Re-enter new password"
                value={confirmNewPassword}
                onChange={e => setConfirmNewPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-xl shadow-lg text-sm"
            >
              Verify Old & Update Admin Password
            </button>

            <button
              type="button"
              onClick={() => setAuthMode('admin-login')}
              className="w-full py-1.5 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Master Admin Login
            </button>
          </form>
        )}

      </div>
    </div>
  );
};
