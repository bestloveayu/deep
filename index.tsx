import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';
import './index.css';

/**
 * 將 File 物件轉換為 Gemini API 需要的格式。
 * @param file 使用者上傳的圖片檔案。
 * @returns 一個包含 base64 編碼圖片數據和 MIME 類型的物件。
 */
const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

const App = () => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  /**
   * 處理檔案輸入框的變更事件。
   * @param event 檔案輸入事件。
   */
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageSrc(reader.result as string);
      };
      reader.readAsDataURL(file);
      setResult(''); // 清除上一次的結果
      setError('');  // 清除上一次的錯誤
    }
  };

  /**
   * 呼叫 Gemini API 來分析圖片。
   */
  const analyzeImage = async () => {
    if (!imageFile) {
      setError('請先選擇一張圖片。');
      return;
    }

    setLoading(true);
    setResult('');
    setError('');

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const imagePart = await fileToGenerativePart(imageFile);
      const prompt = "分析這張圖片中的臉孔。這是一張由AI生成的虛假人臉，還是一張真實的人臉照片？請只回答 'AI 生成的臉孔' 或 '真實的人臉'。";

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, { text: prompt }] },
      });

      setResult(response.text);
    } catch (err) {
      console.error(err);
      setError('分析時發生錯誤，請稍後再試。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>AI 人臉還是真人臉部？</h1>
      <p>上傳一張圖片，讓 AI 幫你判斷這是真人還是 AI 生成的臉孔。</p>

      <div className="card">
        <div className="image-uploader">
          {imageSrc ? (
            <img src={imageSrc} alt="已上傳的臉部圖片" className="preview-image" />
          ) : (
            <div className="placeholder">請選擇一張圖片</div>
          )}
          <input type="file" id="file-upload" accept="image/*" onChange={handleFileChange} aria-label="上傳圖片"/>
          <label htmlFor="file-upload" className="upload-button">選擇圖片</label>
        </div>

        <button onClick={analyzeImage} disabled={!imageFile || loading} className="analyze-button">
          {loading ? '分析中...' : '開始辨識'}
        </button>

        {loading && <div className="loader" role="status" aria-live="polite"></div>}

        {error && <div className="result error">{error}</div>}

        {result && (
          <div className="result">
            <h2>辨識結果：</h2>
            <p>{result}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
