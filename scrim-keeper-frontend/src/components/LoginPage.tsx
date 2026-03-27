import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";

interface LoginPageProps {
  onLogin: (userData: any) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };
      
      console.log(`[AUTH] Sending ${endpoint} request for:`, email);
      const response = await axios.post(`${API_URL}${endpoint}`, payload);
      
      const data = response.data;
      console.log(`[AUTH] Success:`, email);
      
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      onLogin(data);
    } catch (err: any) {
      console.error('[AUTH] Error:', err);
      // Task 2: Show specific backend error messages
      setError(err.response?.data?.message || "Authentication failed. Protocol interrupted.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    setError("");
    try {
      console.log("[GOOGLE] Credential received, verifying with backend...");
      // Task 3: Send ID token to backend verify route
      const response = await axios.post(`${API_URL}/auth/google`, { 
        idToken: credentialResponse.credential 
      });
      
      const data = response.data;
      console.log("[GOOGLE] Success, user verified:", data.email);
      
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data));
      onLogin(data);
    } catch (err: any) {
      console.error('[GOOGLE] Auth Failure:', err);
      setError(err.response?.data?.message || "Google Authentication Protocol Failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] flex flex-col items-center justify-center text-white p-4 font-sans">
      <div className="bg-[#15151A] w-full max-w-md p-8 rounded-2xl border border-[#2A2A35] shadow-2xl">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-black tracking-tighter mb-2 text-blue-500 italic">SCRIM KEEPER</h1>
          <p className="text-gray-400 font-medium tracking-tight">E-Sports Analytics Division</p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-4 rounded-xl mb-6 text-sm text-center font-bold animate-pulse">
            {error.toUpperCase()}
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2 ml-1 italic">Operative Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="NICKNAME"
                className="w-full bg-[#0B0B0F] border border-[#2A2A35] rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 transition-all text-sm font-bold uppercase placeholder:text-gray-700"
                required
              />
            </div>
          )}
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2 ml-1 italic">Email ID</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="TARGET@DOMAIN.COM"
              className="w-full bg-[#0B0B0F] border border-[#2A2A35] rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 transition-all text-sm font-bold placeholder:text-gray-700"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-2 ml-1 italic">Access Key</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#0B0B0F] border border-[#2A2A35] rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 transition-all text-sm font-bold placeholder:text-gray-700"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-600/20 transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-wait mt-4 uppercase tracking-widest text-xs italic"
          >
            {loading ? "AUTHENTICATING..." : isRegister ? "REGISTER OPERATIVE" : "SECURE LOGIN"}
          </button>
        </form>

        <div className="relative my-10">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#2A2A35]"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase">
            <span className="bg-[#15151A] px-4 text-gray-600 font-black tracking-[0.3em]">Alternative Protocol</span>
          </div>
        </div>

        <div className="flex justify-center mb-8">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => setError("Google protocol failure")}
            theme="filled_black"
            shape="pill"
            text="signin_with"
            size="large"
            width="100%"
          />
        </div>

        <p className="mt-8 text-center text-xs text-gray-600 font-bold uppercase tracking-widest">
          {isRegister ? "Already in the database?" : "New operative?"}{" "}
          <button
            onClick={() => setIsRegister(!isRegister)}
            className="text-blue-500 hover:text-blue-400 font-black transition-colors underline underline-offset-4"
          >
            {isRegister ? "SIGN IN" : "REGISTER NOW"}
          </button>
        </p>
      </div>
    </div>
  );
}
