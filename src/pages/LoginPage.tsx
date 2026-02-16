import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Mail, Lock, Loader } from "lucide-react";
import "./LoginPage.css";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:3001/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        localStorage.setItem("token", data.data.token);
        localStorage.setItem("user", JSON.stringify(data.data.user));
        navigate("/");
      } else {
        setError(data.error || "خطا در ورود به سیستم");
      }
    } catch (error: any) {
      setError("خطا در ارتباط با سرور");
      console.error("Login error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-wrapper">
        {/* Left Side - Image */}
        <div className="login-image-section">
          <div className="image-overlay">
            <div className="overlay-content">
              <div className="logo-circle-large">
                <Shield size={48} strokeWidth={2} />
              </div>
              <h2>دیده‌بان خبری</h2>
              <p>سامانه هوشمند تحلیل و پایش اخبار</p>
            </div>
          </div>
          <img src="/login.png" alt="Login" className="login-bg-image" />
        </div>

        {/* Right Side - Form */}
        <div className="login-form-section">
          <div className="login-container">
            <div className="login-header">
              <h1>ورود به سامانه</h1>
              <p>لطفاً اطلاعات خود را وارد کنید</p>
            </div>

            <form onSubmit={handleLogin} className="login-form">
              {error && (
                <div className="error-message">
                  <span>⚠️</span>
                  {error}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="email">
                  <Mail size={16} />
                  ایمیل
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@domain.com"
                  required
                  disabled={loading}
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">
                  <Lock size={16} />
                  رمز عبور
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>

              <button type="submit" className="login-btn" disabled={loading}>
                {loading ? (
                  <>
                    <Loader size={18} className="spinner" />
                    در حال ورود...
                  </>
                ) : (
                  "ورود به سامانه"
                )}
              </button>

              <div className="login-hint">
                <p className="hint-title">اطلاعات پیش‌فرض:</p>
                <div className="hint-content">
                  <div className="hint-item">
                    <span className="hint-label">ایمیل:</span>
                    <span className="hint-value">admin@example.com</span>
                  </div>
                  <div className="hint-item">
                    <span className="hint-label">رمز عبور:</span>
                    <span className="hint-value">admin123</span>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
