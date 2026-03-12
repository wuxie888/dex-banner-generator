'use client';

import { useState, useEffect } from 'react';
import Head from 'next/head';

const TRANSLATIONS = {
  en: {
    engineConfigBtn: 'Engine Config',
    heroTitle: <>Generate <span className="highlight">3:1 Crypto Banners</span><br /> Instantly with AI.</>,
    heroSub: 'Input your token contract and get a mathematically perfect, ultra-wide 1500x500 panoramic header engineered specifically for premium Twitter backgrounds.',
    contractLabel: 'Token Contract Address',
    contractPlaceholder: 'e.g. 0x9e20...',
    logoLabel: 'Upload Ref Logo (Optional)',
    clickToUpload: 'Click to Upload Image...',
    selected: 'Selected: ',
    generateBtn: 'Generate Panorama',
    generatingBtn: 'Engineering Banner...',
    downloadBtn: 'Download HQ Image',
    clearBtn: 'Clear',
    missingConfig: 'Missing Generation Engine Config.',
    configureBtn: 'Configure',
    settingsTitle: 'Generation Engine Config',
    modelPlatform: 'Model Platform',
    platformModel: 'Platform Model',
    apiBase: 'API Base',
    authMethod: 'Auth Method',
    apiKey: 'API Key',
    localStoreMsg: 'Your configuration is stored locally in your browser.',
    saveBtn: 'Save & Close',
    errContract: 'Contract address is strictly required!',
    errConfig: 'Please configure your API Key in Settings first.',
  },
  zh: {
    engineConfigBtn: '引擎配置',
    heroTitle: <>使用 AI 瞬间生成<br/><span className="highlight">3:1 推特头图</span></>,
    heroSub: '输入您的代币合约，获取数学上完美的 1500x500 超宽全景推特背景图。',
    contractLabel: '代币合约地址',
    contractPlaceholder: '例如 0x9e20...',
    logoLabel: '上传参考 Logo（可选）',
    clickToUpload: '点击上传图片...',
    selected: '已选择: ',
    generateBtn: '生成推特全景图',
    generatingBtn: '正在生成头图...',
    downloadBtn: '下载高清头图',
    clearBtn: '清除',
    missingConfig: '缺失生成引擎配置。',
    configureBtn: '去配置',
    settingsTitle: '生成引擎配置',
    modelPlatform: '模型平台 (Model Platform)',
    platformModel: '平台模型 (Platform Model)',
    apiBase: 'API Base (代理地址)',
    authMethod: '鉴权方式 (Auth Method)',
    apiKey: 'API 密钥 (API Key)',
    localStoreMsg: '您的配置仅安全地保存在浏览器本地缓存中。',
    saveBtn: '保存并关闭',
    errContract: '必须填写代币合约地址！',
    errConfig: '请先在设置中配置您的 API Key。',
  }
};

export default function Home() {
  const [lang, setLang] = useState<'en' | 'zh'>('en');
  
  const [contract, setContract] = useState('');
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // BYOK State
  const [userApiKey, setUserApiKey] = useState('');
  const [userApiBase, setUserApiBase] = useState('https://generativelanguage.googleapis.com');
  const [showSettings, setShowSettings] = useState(false);

  // Load API Key from localStorage on mount
  useEffect(() => {
    const storedKey = localStorage.getItem('user_gemini_api_key');
    const storedBase = localStorage.getItem('user_gemini_api_base');

    if (storedKey) setUserApiKey(storedKey);
    if (storedBase) setUserApiBase(storedBase);

    if (typeof navigator !== 'undefined' && navigator.language.startsWith('zh')) {
      setLang('zh');
    }
  }, []);

  const saveApiKey = () => {
    localStorage.setItem('user_gemini_api_key', userApiKey);
    localStorage.setItem('user_gemini_api_base', userApiBase);
    setShowSettings(false);
  };

  const toggleLang = () => {
    setLang(lang === 'en' ? 'zh' : 'en');
  };

  const t = TRANSLATIONS[lang];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setLogoBase64(null);
      setLogoName('');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract.trim()) {
      setErrorMsg(t.errContract);
      return;
    }
    setErrorMsg('');
    setIsGenerating(true);
    setBannerUrl(null);

    if (!userApiKey.trim()) {
      setErrorMsg(t.errConfig);
      setIsGenerating(false);
      return;
    }

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          contractAddress: contract, 
          logoPath: logoBase64,
          userApiKey: userApiKey,
          userApiBase: userApiBase
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed.');
      }

      setBannerUrl(`data:image/png;base64,${data.image}`);

    } catch (err: any) {
      setErrorMsg(err.message || 'An unknown error occurred.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!bannerUrl) return;
    const link = document.createElement('a');
    link.href = bannerUrl;
    link.download = `3-1-Premium-Banner-${Date.now()}.png`;
    link.click();
  };

  return (
    <>
      <Head>
        <title>OmniBanner - AI Crypto Header Generation</title>
      </Head>

      <div className="ambient-bg"></div>

      {/* --- Top Nav --- */}
      <nav className="top-nav" style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', padding: '1.5rem 2rem', position: 'relative', zIndex: 10 }}>
        <button className="secondary-button" style={{ padding: '0.4rem 0.8rem', minWidth: '40px' }} onClick={toggleLang}>
          {lang === 'en' ? '中' : 'EN'}
        </button>
        <button className="secondary-button" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowSettings(!showSettings)}>
          {t.engineConfigBtn}
        </button>
      </nav>

      <main className="container">

        {/* --- Hero Section --- */}
        <h1 className="hero-title">{t.heroTitle}</h1>
        <p className="hero-subtitle">{t.heroSub}</p>

        {/* --- Glass Input Interface --- */}
        <div className="glass-panel">
          {showSettings ? (
            <div className="settings-panel">
              <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-main)', display: 'flex', justifyContent: 'space-between' }}>
                  <span>{t.settingsTitle}</span>
                  <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
                </h3>

                <div className="input-group">
                  <label className="input-label">{t.modelPlatform}</label>
                  <select className="modern-input" defaultValue="Gemini / OpenAI Proxy">
                    <option value="Gemini / OpenAI Proxy">Google Gemini / OpenAI Proxy</option>
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label">{t.platformModel}</label>
                  <select className="modern-input" defaultValue="hybrid">
                    <option value="hybrid">gemini-2.5-flash / imagen-4</option>
                  </select>
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="apiBase">{t.apiBase}</label>
                  <input
                    id="apiBase"
                    className="modern-input"
                    type="text"
                    placeholder="https://api.openai.com/v1"
                    value={userApiBase}
                    onChange={(e) => setUserApiBase(e.target.value)}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="apiKey">{t.apiKey}</label>
                  <input
                    id="apiKey"
                    className="modern-input"
                    type="password"
                    placeholder="AIzaSy..."
                    value={userApiKey}
                    onChange={(e) => setUserApiKey(e.target.value)}
                  />
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    {t.localStoreMsg}
                  </p>
                </div>
                
                <button className="primary-button" style={{ marginTop: '1rem' }} onClick={saveApiKey}>{t.saveBtn}</button>
              </div>
            ) : (
              <form onSubmit={handleGenerate}>
                <div className="input-group">
                  <label className="input-label" htmlFor="contract">{t.contractLabel}</label>
                  <input
                    id="contract"
                    className="modern-input"
                    type="text"
                    placeholder={t.contractPlaceholder}
                    value={contract}
                    onChange={(e) => setContract(e.target.value)}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label" htmlFor="logoUpload">{t.logoLabel}</label>
                  <div className="file-upload-wrapper">
                    <input 
                      id="logoUpload"
                      type="file" 
                      accept="image/*"
                      onChange={handleFileChange}
                      className="file-input-hidden"
                    />
                    <label htmlFor="logoUpload" className="modern-input file-input-button">
                      {logoName ? `${t.selected}${logoName}` : t.clickToUpload}
                    </label>
                  </div>
                </div>

                {errorMsg && (
                  <p style={{ color: '#ef4444', marginBottom: '1rem', fontSize: '0.875rem' }}>
                    {errorMsg}
                  </p>
                )}

                {(!userApiKey) && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
                    <p style={{ color: '#ef4444', fontSize: '0.875rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {t.missingConfig}
                      <button type="button" onClick={() => setShowSettings(true)} style={{ background: 'none', border: 'none', color: 'var(--accent-glow)', cursor: 'pointer', textDecoration: 'underline' }}>{t.configureBtn}</button>
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={isGenerating || !userApiKey}
                  style={{ opacity: !userApiKey ? 0.5 : 1, cursor: !userApiKey ? 'not-allowed' : 'pointer' }}
                >
                  {isGenerating ? (
                    <><span className="spinner"></span> {t.generatingBtn}</>
                  ) : (
                    t.generateBtn
                  )}
                </button>
              </form>
            )}
        </div>

        {/* --- Results Display --- */}
        {bannerUrl && (
          <div className="result-container">
            <div className="banner-preview">
              {/* Using standard img to handle base64 smoothly outside Next Image constraints */}
              <img src={bannerUrl} alt="Generated 3:1 Banner" />
            </div>
            <div className="download-actions">
              <button
                className="primary-button"
                style={{ width: 'auto', padding: '0.75rem 2rem' }}
                onClick={handleDownload}
              >
                {t.downloadBtn}
              </button>
              <button
                className="secondary-button"
                onClick={() => setBannerUrl(null)}
              >
                {t.clearBtn}
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
