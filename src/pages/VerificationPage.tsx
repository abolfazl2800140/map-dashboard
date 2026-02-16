import React, { useState } from "react";
import {
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  HelpCircle,
  Loader2,
  Globe,
  FileText,
  Brain,
  Shield,
  ExternalLink,
} from "lucide-react";
import type { NewsVerification, VerificationStep } from "../types/news";

const initialSteps: VerificationStep[] = [
  {
    id: "1",
    title: "دریافت محتوای خبر",
    description: "استخراج متن و اطلاعات از لینک",
    status: "pending",
  },
  {
    id: "2",
    title: "جستجو در منابع معتبر",
    description: "بررسی خبرگزاری‌های رسمی",
    status: "pending",
  },
  {
    id: "3",
    title: "تحلیل شبکه‌های اجتماعی",
    description: "بررسی واکنش‌ها و منابع مرتبط",
    status: "pending",
  },
  {
    id: "4",
    title: "مقایسه با پایگاه داده",
    description: "تطبیق با اخبار تأیید شده قبلی",
    status: "pending",
  },
  {
    id: "5",
    title: "تحلیل هوش مصنوعی",
    description: "بررسی الگوهای اخبار جعلی",
    status: "pending",
  },
  {
    id: "6",
    title: "نتیجه‌گیری نهایی",
    description: "ارائه حکم صحت‌سنجی",
    status: "pending",
  },
];

const verdictConfig = {
  true: { label: "صحیح", color: "#22c55e", icon: CheckCircle2 },
  false: { label: "نادرست", color: "#ef4444", icon: XCircle },
  partially_true: { label: "تا حدی صحیح", color: "#f59e0b", icon: AlertCircle },
  unverifiable: { label: "غیرقابل تأیید", color: "#6b7280", icon: HelpCircle },
};

const VerificationPage: React.FC = () => {
  const [newsUrl, setNewsUrl] = useState("");
  const [verification, setVerification] = useState<NewsVerification | null>(
    null
  );
  const [isVerifying, setIsVerifying] = useState(false);

  const startVerification = async () => {
    if (!newsUrl.trim()) return;

    setIsVerifying(true);
    const newVerification: NewsVerification = {
      id: `ver-${Date.now()}`,
      newsUrl,
      newsTitle: "در حال استخراج عنوان...",
      status: "analyzing",
      progress: 0,
      steps: initialSteps.map((s) => ({ ...s, status: "pending" })),
      createdAt: new Date(),
    };
    setVerification(newVerification);

    // Simulate verification process
    for (let i = 0; i < initialSteps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setVerification((prev) => {
        if (!prev) return prev;
        const newSteps = [...prev.steps];

        // Complete current step
        newSteps[i] = {
          ...newSteps[i],
          status: "completed",
          result: getStepResult(i),
          timestamp: new Date(),
        };

        // Start next step if exists
        if (i + 1 < newSteps.length) {
          newSteps[i + 1] = { ...newSteps[i + 1], status: "running" };
        }

        const progress = Math.round(((i + 1) / initialSteps.length) * 100);

        return {
          ...prev,
          newsTitle:
            i === 0 ? "تحولات جدید در منطقه خاورمیانه" : prev.newsTitle,
          steps: newSteps,
          progress,
        };
      });
    }

    // Final result
    await new Promise((resolve) => setTimeout(resolve, 500));

    const verdicts: NewsVerification["verdict"][] = [
      "true",
      "partially_true",
      "false",
      "unverifiable",
    ];
    const randomVerdict = verdicts[Math.floor(Math.random() * verdicts.length)];
    const score =
      randomVerdict === "true"
        ? 85 + Math.random() * 15
        : randomVerdict === "partially_true"
        ? 50 + Math.random() * 30
        : randomVerdict === "false"
        ? Math.random() * 30
        : 40 + Math.random() * 20;

    setVerification((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        status: "completed",
        progress: 100,
        finalScore: Math.round(score),
        verdict: randomVerdict,
        summary: getSummary(randomVerdict),
        sources: ["خبرگزاری ایرنا", "BBC فارسی", "رویترز", "تسنیم"],
        completedAt: new Date(),
      };
    });

    setIsVerifying(false);
  };

  const getStepResult = (stepIndex: number): string => {
    const results = [
      "✓ محتوای خبر با موفقیت استخراج شد",
      "✓ ۳ منبع معتبر مرتبط یافت شد",
      "✓ ۱۲۵ واکنش در شبکه‌های اجتماعی بررسی شد",
      "✓ ۲ خبر مشابه در پایگاه داده یافت شد",
      "✓ الگوی محتوا تحلیل شد",
      "✓ نتیجه‌گیری انجام شد",
    ];
    return results[stepIndex];
  };

  const getSummary = (verdict: NewsVerification["verdict"]): string => {
    const summaries = {
      true: "این خبر توسط چندین منبع معتبر تأیید شده است. محتوای آن با گزارش‌های رسمی همخوانی دارد.",
      false:
        "این خبر با منابع معتبر همخوانی ندارد و نشانه‌های اخبار جعلی در آن مشاهده شده است.",
      partially_true:
        "بخشی از این خبر صحیح است اما برخی جزئیات آن قابل تأیید نیست یا اغراق‌آمیز است.",
      unverifiable:
        "منابع کافی برای تأیید یا رد این خبر وجود ندارد. نیاز به بررسی بیشتر است.",
    };
    return summaries[verdict || "unverifiable"];
  };

  const resetVerification = () => {
    setVerification(null);
    setNewsUrl("");
  };

  return (
    <div className="verification-page">
      <header className="verification-header">
        <h1>
          <Shield size={24} />
          صحت‌سنجی اخبار
        </h1>
      </header>

      <div className="verification-container">
        {/* Input Section */}
        <div className="verification-input-section">
          <div className="input-card">
            <h2>
              <Search size={20} />
              بررسی صحت خبر
            </h2>
            <p>لینک یا متن خبر مورد نظر را وارد کنید تا صحت آن بررسی شود.</p>
            <div className="url-input-group">
              <input
                type="url"
                value={newsUrl}
                onChange={(e) => setNewsUrl(e.target.value)}
                placeholder="https://example.com/news/..."
                disabled={isVerifying}
              />
              <button
                className="verify-btn"
                onClick={startVerification}
                disabled={!newsUrl.trim() || isVerifying}
              >
                {isVerifying ? (
                  <Loader2 className="spin" size={20} />
                ) : (
                  <Search size={20} />
                )}
                {isVerifying ? "در حال بررسی..." : "بررسی کن"}
              </button>
            </div>
          </div>
        </div>

        {/* Verification Progress */}
        {verification && (
          <div className="verification-result">
            {/* News Info */}
            <div className="news-info-card">
              <h3>{verification.newsTitle}</h3>
              <a
                href={verification.newsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={14} />
                {verification.newsUrl}
              </a>
            </div>

            {/* Progress Bar */}
            <div className="progress-section">
              <div className="progress-header">
                <span>پیشرفت تحلیل</span>
                <span className="progress-percent">
                  {verification.progress}%
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${verification.progress}%` }}
                />
              </div>
            </div>

            {/* Steps */}
            <div className="verification-steps">
              {verification.steps.map((step, index) => (
                <div key={step.id} className={`step-item ${step.status}`}>
                  <div className="step-icon">
                    {step.status === "completed" && <CheckCircle2 size={20} />}
                    {step.status === "running" && (
                      <Loader2 className="spin" size={20} />
                    )}
                    {step.status === "pending" && (
                      <div className="step-number">{index + 1}</div>
                    )}
                    {step.status === "failed" && <XCircle size={20} />}
                  </div>
                  <div className="step-content">
                    <div className="step-header">
                      <span className="step-title">{step.title}</span>
                      {step.timestamp && (
                        <span className="step-time">
                          {step.timestamp.toLocaleTimeString("fa-IR", {
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="step-description">{step.description}</p>
                    {step.result && (
                      <p className="step-result">{step.result}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Final Result */}
            {verification.status === "completed" && verification.verdict && (
              <div className="final-result">
                <div
                  className="verdict-card"
                  style={{
                    borderColor: verdictConfig[verification.verdict].color,
                  }}
                >
                  <div
                    className="verdict-icon"
                    style={{
                      background: verdictConfig[verification.verdict].color,
                    }}
                  >
                    {React.createElement(
                      verdictConfig[verification.verdict].icon,
                      { size: 32 }
                    )}
                  </div>
                  <div className="verdict-info">
                    <span className="verdict-label">نتیجه صحت‌سنجی</span>
                    <span
                      className="verdict-value"
                      style={{
                        color: verdictConfig[verification.verdict].color,
                      }}
                    >
                      {verdictConfig[verification.verdict].label}
                    </span>
                  </div>
                  <div className="verdict-score">
                    <span className="score-label">امتیاز اعتبار</span>
                    <span
                      className="score-value"
                      style={{
                        color: verdictConfig[verification.verdict].color,
                      }}
                    >
                      {verification.finalScore}%
                    </span>
                  </div>
                </div>

                <div className="summary-card">
                  <h4>خلاصه تحلیل</h4>
                  <p>{verification.summary}</p>
                </div>

                {verification.sources && (
                  <div className="sources-card">
                    <h4>منابع بررسی شده</h4>
                    <div className="sources-list">
                      {verification.sources.map((source, i) => (
                        <span key={i} className="source-tag">
                          <Globe size={14} />
                          {source}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button className="reset-btn" onClick={resetVerification}>
                  بررسی خبر جدید
                </button>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!verification && (
          <div className="verification-empty">
            <div className="empty-features">
              <div className="feature-card">
                <Globe size={32} />
                <h3>جستجوی وب</h3>
                <p>بررسی خبر در منابع معتبر اینترنتی</p>
              </div>
              <div className="feature-card">
                <Brain size={32} />
                <h3>هوش مصنوعی</h3>
                <p>تحلیل محتوا با الگوریتم‌های پیشرفته</p>
              </div>
              <div className="feature-card">
                <FileText size={32} />
                <h3>مقایسه منابع</h3>
                <p>تطبیق با پایگاه داده اخبار تأیید شده</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerificationPage;
