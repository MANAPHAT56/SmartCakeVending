import { useState } from 'react';

/* ───────────────────────────────────────────
   PromptPay QR overlay — shown after confirm
─────────────────────────────────────────── */
function PromptPayOverlay({ slot, onClose }) {
  const product = slot.product;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(180,40,120,0.45)', backdropFilter: 'blur(6px)' }}
    >
      <div
        className="relative flex flex-col items-center rounded-3xl px-8 py-8 shadow-2xl"
        style={{
          background: 'linear-gradient(160deg,#fff5fb,#fce8ff)',
          border: '3px solid #ffb0dd',
          minWidth: 320,
        }}
      >
        {/* close */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full px-3 py-1 text-sm font-black"
          style={{ background: '#ffd6ef', color: '#c030a0' }}
        >
          ✕
        </button>

        <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 13, color: '#d060b0', marginBottom: 4 }}>
          🌸 สแกนชำระเงิน PromptPay
        </p>

        <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 22, color: '#b030b0', marginBottom: 16 }}>
          {product?.name}
        </p>

        {/* QR placeholder */}
        <div
          className="flex items-center justify-center rounded-2xl"
          style={{ width: 200, height: 200, background: 'white', border: '3px solid #f0c0e0', marginBottom: 16 }}
        >
          <svg viewBox="0 0 160 160" width="170" height="170" xmlns="http://www.w3.org/2000/svg">
            {/* corner squares */}
            <rect x="10" y="10" width="50" height="50" rx="6" fill="#e040a0"/>
            <rect x="16" y="16" width="38" height="38" rx="4" fill="white"/>
            <rect x="22" y="22" width="26" height="26" rx="2" fill="#e040a0"/>

            <rect x="100" y="10" width="50" height="50" rx="6" fill="#e040a0"/>
            <rect x="106" y="16" width="38" height="38" rx="4" fill="white"/>
            <rect x="112" y="22" width="26" height="26" rx="2" fill="#e040a0"/>

            <rect x="10" y="100" width="50" height="50" rx="6" fill="#e040a0"/>
            <rect x="16" y="106" width="38" height="38" rx="4" fill="white"/>
            <rect x="22" y="112" width="26" height="26" rx="2" fill="#e040a0"/>

            {/* data dots */}
            {[74,82,90,98].map(x => [74,82,90,98].map(y =>
              Math.random() > 0.45 ? <rect key={`${x}${y}`} x={x} y={y} width="6" height="6" rx="1" fill="#b040d0"/> : null
            ))}
            <rect x="74" y="74" width="12" height="12" rx="2" fill="#e040a0"/>
            <rect x="100" y="74" width="8" height="8" rx="1" fill="#e040a0"/>
            <rect x="74" y="100" width="8" height="8" rx="1" fill="#b040d0"/>
            <rect x="112" y="100" width="6" height="6" rx="1" fill="#e040a0"/>
            <rect x="120" y="112" width="8" height="8" rx="1" fill="#b040d0"/>
            <rect x="100" y="120" width="14" height="6" rx="1" fill="#e040a0"/>

            {/* logo center */}
            <rect x="68" y="68" width="24" height="24" rx="4" fill="white"/>
            <text x="80" y="84" textAnchor="middle" fontSize="14" fill="#e040a0" fontWeight="bold">💳</text>
          </svg>
        </div>

        <div
          className="rounded-2xl px-6 py-3 text-center"
          style={{ background: 'linear-gradient(135deg,#ff5ca8,#c030c0)', color: 'white' }}
        >
          <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 28 }}>
            ฿{product?.price?.toFixed(0)}
          </p>
          <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 13, opacity: 0.85 }}>
            สแกนภายใน 5 นาที
          </p>
        </div>

        <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 12, color: '#c080c0', marginTop: 12 }}>
          🐻 ขอบคุณที่ใช้บริการ Kawaii Cakes!
        </p>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────
   Confirm modal — shown when card is tapped
─────────────────────────────────────────── */
function ConfirmModal({ slot, onConfirm, onCancel }) {
  const product = slot.product;
  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center pb-8"
      style={{ background: 'rgba(160,30,100,0.35)', backdropFilter: 'blur(4px)' }}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-3xl px-6 py-6 shadow-2xl"
        style={{
          background: 'linear-gradient(160deg,#fff5fb,#fce8ff)',
          border: '2.5px solid #ffb0dd',
          margin: '0 16px',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center gap-4">
          {product?.image_url ? (
            <img src={product.image_url} alt={product.name} className="h-20 w-20 rounded-2xl object-cover" style={{ border: '2px solid #ffc0e8' }}/>
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl text-5xl" style={{ background: '#fff0f8', border: '2px solid #ffc0e8' }}>
              🍰
            </div>
          )}
          <div>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 18, color: '#c030a0', lineHeight: 1.3 }}>
              {product?.name}
            </p>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: 28, background: 'linear-gradient(90deg,#e8508a,#b84fcb)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              ฿{product?.price?.toFixed(0)}
            </p>
            <p style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: 12, color: '#cc88b0' }}>
              ช่อง #{slot.slot_number} · คงเหลือ {slot.stock_quantity}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-2xl py-3 font-black"
            style={{ background: '#ffeaf6', color: '#c060a0', border: '2px solid #ffc0e0', fontFamily: "'Nunito',sans-serif", fontSize: 15 }}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-2xl py-3 font-black text-white"
            style={{
              background: 'linear-gradient(135deg,#ff5ca8,#c030c0)',
              boxShadow: '0 6px 18px rgba(200,50,180,0.45)',
              fontFamily: "'Nunito',sans-serif",
              fontSize: 15,
              border: 'none',
            }}
          >
            💳 ยืนยันชำระเงิน
          </button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────────────────────
   ProductCard — design only, props unchanged
─────────────────────────────────────────── */
export default function ProductCard({ slot, onSelect }) {
  const product = slot.product;
  const available = product && slot.stock_quantity > 0;

  const [showConfirm, setShowConfirm] = useState(false);
  const [showQR, setShowQR] = useState(false);

  function handleClick() {
    if (!available) return;
    setShowConfirm(true);
  }

  function handleConfirm() {
    setShowConfirm(false);
    setShowQR(true);
    onSelect(slot); // still calls parent as before
  }

  function handleClose() {
    setShowQR(false);
    setShowConfirm(false);
  }

  return (
    <>
      {/* Modals */}
      {showConfirm && !showQR && (
        <ConfirmModal slot={slot} onConfirm={handleConfirm} onCancel={() => setShowConfirm(false)} />
      )}
      {showQR && (
        <PromptPayOverlay slot={slot} onClose={handleClose} />
      )}

      {/* Card */}
      <button
        type="button"
        disabled={!available}
        onClick={handleClick}
        className={`flex h-full w-full flex-col overflow-hidden transition active:scale-[0.97] ${
          available ? 'cursor-pointer' : 'cursor-not-allowed'
        }`}
        style={{
          borderRadius: 24,
          border: available ? '2.5px solid #ffd6ef' : '2px solid #f0c0d8',
          background: available
            ? 'linear-gradient(160deg,#fff5fb 0%,#fce8ff 100%)'
            : 'linear-gradient(160deg,#f8f0f5,#f0e8f4)',
          boxShadow: available
            ? '0 4px 18px rgba(255,120,190,0.18), inset 0 1px 0 rgba(255,255,255,0.8)'
            : 'none',
          opacity: available ? 1 : 0.45,
          fontFamily: "'Nunito', sans-serif",
        }}
      >
        {/* Image area */}
        <div className="relative flex-1 overflow-hidden" style={{ background: available ? 'linear-gradient(180deg,#fff0f8,#fce8ff)' : '#f5eef5' }}>
          {product?.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
              draggable={false}
              style={{ filter: available ? 'none' : 'grayscale(0.5)' }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-1">
              <span style={{ fontSize: 44, filter: 'drop-shadow(0 3px 6px rgba(200,80,160,0.2))' }}>
                {available ? '🍰' : '—'}
              </span>
            </div>
          )}

          {/* Slot badge */}
          <span
            className="absolute left-2 top-2 font-black"
            style={{
              background: 'linear-gradient(135deg,#ff82c8,#e040a0)',
              color: 'white',
              fontSize: 11,
              padding: '3px 9px',
              borderRadius: 10,
              boxShadow: '0 2px 6px rgba(200,50,120,0.35)',
            }}
          >
            #{slot.slot_number}
          </span>

          {/* Sold out ribbon */}
          {!available && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ background: 'rgba(240,200,225,0.55)' }}
            >
              <span
                className="rotate-[-20deg] font-black"
                style={{
                  background: '#ff5c9b',
                  color: 'white',
                  fontSize: 13,
                  padding: '4px 14px',
                  borderRadius: 10,
                  display: 'inline-block',
                }}
              >
                หมดแล้ว!
              </span>
            </div>
          )}
        </div>

        {/* Info area */}
        <div className="px-3 pb-3 pt-2" style={{ background: 'transparent' }}>
          <p
            className="truncate font-black"
            style={{ fontSize: 15, color: available ? '#c0306e' : '#b090a8', marginBottom: 3 }}
          >
            {product?.name ?? 'ว่าง'}
          </p>
          <div className="flex items-center justify-between">
            <p
              className="font-black"
              style={{
                fontSize: 19,
                background: available ? 'linear-gradient(90deg,#e8508a,#b84fcb)' : 'none',
                WebkitBackgroundClip: available ? 'text' : 'unset',
                WebkitTextFillColor: available ? 'transparent' : '#b090a8',
                color: available ? 'unset' : '#b090a8',
              }}
            >
              {product ? `฿${product.price.toFixed(0)}` : '—'}
            </p>
            <p style={{ fontSize: 11, fontWeight: 700, color: '#cc88b0' }}>
              เหลือ {slot.stock_quantity}
            </p>
          </div>
        </div>
      </button>
    </>
  );
}