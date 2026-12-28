import React, { useId } from 'react';

// Decorative interface artwork. All labels and learning data remain in HTML.
export default function StudyIllustration({ type = 'study' }) {
  const id = useId().replace(/:/g, '');
  const plan = type === 'plan';
  return <svg className="study-illustration" viewBox="0 0 320 180" aria-hidden="true">
    <defs>
      <linearGradient id={id + '-paper'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fff"/><stop offset="1" stopColor="#e0e7ff"/>
      </linearGradient>
      <linearGradient id={id + '-cover'} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#818cf8"/><stop offset="1" stopColor="#4338ca"/>
      </linearGradient>
    </defs>
    <ellipse cx="161" cy="152" rx="123" ry="13" fill="#c7d2fe"/>
    <g fill="none" stroke="#a5b4fc" strokeWidth="1.5">
      <path d="M32 53h12m-6-6v12M278 31h10m-5-5v10M266 101h8m-4-4v8"/>
      <circle cx="58" cy="28" r="3"/><circle cx="291" cy="79" r="3"/>
    </g>
    {plan ? <>
      <g transform="rotate(-8 126 87)">
        <rect x="56" y="33" width="137" height="111" rx="12" fill="#818cf8"/>
        <rect x="60" y="29" width="137" height="110" rx="12" fill={'url(#' + id + '-paper)'} stroke="#a5b4fc"/>
        <path d="M60 42q0-13 13-13h111q13 0 13 13v13H60Z" fill={'url(#' + id + '-cover)'}/>
        <path d="M82 24v15m91-15v15" stroke="#312e81" strokeWidth="5" strokeLinecap="round"/>
        {[0,1,2,3,4,5].map((n) => <g key={n} transform={'translate(' + (78 + n%3*36) + ' ' + (67 + Math.floor(n/3)*31) + ')'}>
          <rect width="24" height="20" rx="5" fill={n < 3 ? '#c7d2fe' : '#e0e7ff'}/>
          {n < 3 && <path d="m6 10 4 4 8-9" fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>}
        </g>)}
      </g>
      <g transform="translate(183 78) rotate(8 42 39)">
        <circle cx="42" cy="40" r="39" fill="#4338ca"/>
        <circle cx="42" cy="38" r="33" fill="#fff" stroke="#a5b4fc" strokeWidth="2"/>
        <path d="M42 15v5m0 36v5M19 38h5m36 0h5" stroke="#818cf8" strokeWidth="2.5" strokeLinecap="round"/>
        <path d="M42 24v15l12 6" fill="none" stroke="#4338ca" strokeWidth="3" strokeLinecap="round"/>
        <circle cx="42" cy="38" r="3" fill="#4f46e5"/>
      </g>
    </> : <>
      <g transform="rotate(-7 100 120)">
        <rect x="44" y="117" width="117" height="24" rx="5" fill="#4338ca"/>
        <path d="M51 120h104v16H51q-6-8 0-16" fill="#f8fafc"/>
        <path d="M57 126h92m-92 5h86" stroke="#c7d2fe"/>
      </g>
      <g transform="rotate(5 200 89)">
        <path d="M119 52q39-14 78 3 38-17 77-3v75q-38-13-77 3-39-16-78-3Z" fill="#4f46e5" stroke="#3730a3" strokeWidth="2"/>
        <path d="M122 45q36-13 75 5 39-18 74-5v73q-36-12-74 5-39-17-75-5Z" fill={'url(#' + id + '-paper)'}/>
        <path d="M197 50v73" stroke="#a5b4fc" strokeWidth="2"/>
        {[0,1,2,3].map(n => <g key={n} stroke="#a5b4fc" strokeWidth="2.5" strokeLinecap="round">
          <path d={'M136 ' + (64+n*11) + 'q23-5 45 4'}/>
          <path d={'M211 ' + (68+n*11) + 'q20-8 44-5'}/>
        </g>)}
        <path d="M232 46v28l7-5 7 3V44" fill="#f59e0b"/>
      </g>
      <g transform="translate(69 46) rotate(-15)">
        <rect width="11" height="52" rx="3" fill="#fbbf24"/>
        <path d="m0 52 5.5 12L11 52Z" fill="#f5d0a9"/>
        <path d="m3 58 2.5 6 2.5-6Z" fill="#4338ca"/>
        <rect width="11" height="8" rx="3" fill="#f472b6"/>
      </g>
    </>}
  </svg>;
}
