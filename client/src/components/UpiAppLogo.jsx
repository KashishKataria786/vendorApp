export function UpiAppLogo({ appId, className = 'w-6 h-6 shrink-0' }) {
  switch (appId) {
    case 'gpay':
      return (
        <svg
          viewBox="0 0 32 32"
          className={className}
          aria-hidden="true"
          role="img"
        >
          <rect width="32" height="32" rx="8" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
          <path
            d="M23.2 16.3c0-.5 0-1-.1-1.5H16v2.9h4.1c-.2 1-.7 1.8-1.5 2.3v1.9h2.4c1.4-1.3 2.2-3.2 2.2-5.6z"
            fill="#4285F4"
          />
          <path
            d="M16 23.8c2 0 3.7-.7 5-1.9l-2.4-1.9c-.7.5-1.5.7-2.6.7-2 0-3.7-1.3-4.3-3.1H9.2v2c1.3 2.5 3.8 4.2 6.8 4.2z"
            fill="#34A853"
          />
          <path
            d="M11.7 17.6c-.2-.5-.2-1-.2-1.6s.1-1.1.2-1.6v-2H9.2C8.7 13.5 8.4 14.7 8.4 16s.3 2.5.8 3.6l2.5-2z"
            fill="#FBBC05"
          />
          <path
            d="M16 11.3c1.1 0 2.1.4 2.9 1.1l2.1-2.1C19.7 9 18 8.2 16 8.2c-3 0-5.5 1.7-6.8 4.2l2.5 2c.6-1.8 2.3-3.1 4.3-3.1z"
            fill="#EA4335"
          />
        </svg>
      );

    case 'phonepe':
      return (
        <svg
          viewBox="0 0 32 32"
          className={className}
          aria-hidden="true"
          role="img"
        >
          <rect width="32" height="32" rx="8" fill="#5F259F" />
          <path
            d="M19.8 11.4h-2.1l-3.4-3.2c-.3-.3-.8-.4-1.2-.2l-1.5.7c-.2.1-.3.4-.1.6l2.5 2.1H9.8c-.3 0-.6.3-.6.6v1.4c0 .3.3.6.6.6h1.3v4.4c0 2.1 1.4 3.4 3.5 3.4.9 0 1.7-.2 2.2-.5v2.7c0 .3.3.6.6.6h1.6c.3 0 .6-.3.6-.6v-10h1.4c.3 0 .6-.3.6-.6V12c0-.3-.3-.6-.6-.6zm-3 7.5c-.4.2-.9.3-1.4.3-.9 0-1.4-.5-1.4-1.4v-3.8h2.8v4.9z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case 'paytm':
      return (
        <svg
          viewBox="0 0 32 32"
          className={className}
          aria-hidden="true"
          role="img"
        >
          <rect width="32" height="32" rx="8" fill="#FFFFFF" stroke="#E5E7EB" strokeWidth="1" />
          <rect x="4" y="10" width="24" height="12" rx="3" fill="#FFFFFF" />
          <text
            x="10.8"
            y="19.2"
            fontFamily="Inter, Arial, sans-serif"
            fontSize="7.4"
            fontWeight="900"
            fill="#002970"
            textAnchor="middle"
          >
            Pay
          </text>
          <text
            x="22"
            y="19.2"
            fontFamily="Inter, Arial, sans-serif"
            fontSize="7.4"
            fontWeight="900"
            fill="#00BAF2"
            textAnchor="middle"
          >
            tm
          </text>
        </svg>
      );

    case 'cred':
      return (
        <svg
          viewBox="0 0 32 32"
          className={className}
          aria-hidden="true"
          role="img"
        >
          <rect width="32" height="32" rx="8" fill="#111111" />
          <path
            d="M8.5 7.5h15v10.2c0 3.7-2.6 6.8-7.5 8.3-4.9-1.5-7.5-4.6-7.5-8.3V7.5z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M11.6 10.6h8.8v6.8c0 2.3-1.6 4.2-4.4 5.2-2.8-1-4.4-2.9-4.4-5.2v-6.8z"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.2"
            strokeLinejoin="round"
            opacity="0.85"
          />
          <path
            d="M18.3 13.7a2.6 2.6 0 1 0 0 3.6"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );

    default:
      return null;
  }
}
