// Navbar.jsx — src/components/Navbar.jsx
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  {
    to: '/machines',
    label: 'จัดการตู้',
    // end: true → active เฉพาะ /machines (ไม่ติด /machines/:id)
    end: true,
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4m6-17h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M9 3v18m6-18v18" />
      </svg>
    ),
  },
  {
    to: '/transactions',
    label: 'จัดการการชำระเงิน',
    end: false,
    icon: (
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
      </svg>
    ),
  },
];

export default function Navbar() {
  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 flex items-center gap-6 h-12">

        {/* Brand */}
        <span className="text-sm font-bold text-slate-800 tracking-tight shrink-0">
          Vending <span className="text-indigo-600">Admin</span>
        </span>

        {/* Links */}
        <div className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors touch-manipulation
                ${isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {item.icon}
                  {item.label}
                  {/* underline indicator */}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-indigo-500" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
}