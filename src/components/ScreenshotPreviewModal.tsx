import { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, Smartphone, X } from 'lucide-react';
import {
  copyPngBlobToClipboard,
  triggerPngDownload,
  type CaptureQuestionResult,
} from '../utils/questionScreenshot';

interface ScreenshotPreviewModalProps {
  capture: CaptureQuestionResult | null;
  onClose: () => void;
}

export function ScreenshotPreviewModal({ capture, onClose }: ScreenshotPreviewModalProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStatusMsg(null);
    setCopied(false);
  }, [capture]);

  useEffect(() => {
    if (!capture) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capture, onClose]);

  if (!capture) return null;

  const sizeKb = Math.max(1, Math.round(capture.byteSize / 1024));
  const canWebShareFiles = (() => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    try {
      const testFile = new File([capture.blob], `${capture.fileName}.png`, { type: 'image/png' });
      return typeof navigator.canShare === 'function' ? navigator.canShare({ files: [testFile] }) : false;
    } catch {
      return false;
    }
  })();

  const handleCopyNow = async () => {
    const ok = await copyPngBlobToClipboard(capture.blob);
    if (ok) {
      setCopied(true);
      setStatusMsg('已写入系统剪贴板，可直接粘贴到微信、QQ 或笔记应用');
      window.setTimeout(() => setCopied(false), 2200);
    } else {
      setStatusMsg('当前手机浏览器不支持网页写入图片剪贴板，请直接长按上方图片保存或转发');
    }
  };

  const handleShareNow = async () => {
    try {
      const safeName = capture.fileName.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 64) || 'question-capture';
      const file = new File([capture.blob], `${safeName}.png`, { type: 'image/png' });
      await navigator.share({
        title: safeName,
        files: [file],
      });
      setStatusMsg('已呼出系统分享面板');
    } catch {
      // User cancelled share sheet
    }
  };

  const handleDownloadNow = () => {
    triggerPngDownload(capture.blob, capture.fileName);
    setStatusMsg('已触发 PNG 图片下载（微信内如被拦截，直接长按上方图片即可保存）');
  };

  return (
    <div
      className="modal-backdrop screenshot-preview-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="题目截图预览与保存"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="screenshot-preview-modal">
        <div className="screenshot-preview-modal__head">
          <div className="screenshot-preview-modal__title">
            <Smartphone size={16} aria-hidden="true" />
            <strong>题目截图已生成（不含解析）</strong>
            <span className="badge num">
              {capture.width}×{capture.height} · {sizeKb} KB
            </span>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="关闭截图预览"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="screenshot-preview-modal__tip">
          {capture.clipboardCopied ? (
            <>
              已同时写入剪贴板（可直接粘贴）；手机端也可直接<strong>长按下方图片</strong>保存至相册或转发。
            </>
          ) : (
            <>
              手机端请直接<strong>长按下方图片</strong>保存至相册或转发，也可点击下方按钮复制、系统分享或下载 PNG。
            </>
          )}
        </p>

        <div className="screenshot-preview-modal__stage">
          <img
            src={capture.objectUrl}
            alt="题目与作答截图"
            className="screenshot-preview-modal__img"
          />
        </div>

        {statusMsg && <div className="screenshot-preview-modal__status">{statusMsg}</div>}

        <div className="screenshot-preview-modal__actions">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => void handleCopyNow()}>
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? '已复制到剪贴板' : '复制到剪贴板'}</span>
          </button>
          {canWebShareFiles && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => void handleShareNow()}
            >
              <Share2 size={14} aria-hidden="true" />
              <span>系统分享 / 存相册</span>
            </button>
          )}
          <button type="button" className="btn btn--secondary btn--sm" onClick={handleDownloadNow}>
            <Download size={14} aria-hidden="true" />
            <span>下载 PNG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
