'use client';

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 bg-white flex flex-col items-center justify-center z-50">
      {/* Animated sparkles — match Figma exactly */}
      <div className="relative flex items-center justify-center mb-8" style={{ width: 100, height: 100 }}>
        {/* Main large diamond */}
        <svg
          className="sparkle-main"
          width="64"
          height="64"
          viewBox="0 0 64 64"
          fill="none"
          style={{ position: 'absolute' }}
        >
          <path
            d="M32 2L38 26H62L42 40L48 64L32 50L16 64L22 40L2 26H26L32 2Z"
            fill="#f4622a"
          />
        </svg>

        {/* Small top-left diamond */}
        <svg
          className="sparkle-small-tl"
          width="28"
          height="28"
          viewBox="0 0 64 64"
          fill="none"
          style={{ position: 'absolute', top: -4, left: -4 }}
        >
          <path
            d="M32 2L38 26H62L42 40L48 64L32 50L16 64L22 40L2 26H26L32 2Z"
            fill="#f4622a"
          />
        </svg>

        {/* Small bottom-right diamond */}
        <svg
          className="sparkle-small-br"
          width="20"
          height="20"
          viewBox="0 0 64 64"
          fill="none"
          style={{ position: 'absolute', bottom: -2, right: -2 }}
        >
          <path
            d="M32 2L38 26H62L42 40L48 64L32 50L16 64L22 40L2 26H26L32 2Z"
            fill="#f4622a"
          />
        </svg>

        {/* Tiny top-right dot */}
        <svg
          className="sparkle-tiny"
          width="12"
          height="12"
          viewBox="0 0 64 64"
          fill="none"
          style={{ position: 'absolute', top: 2, right: -6 }}
        >
          <path
            d="M32 2L38 26H62L42 40L48 64L32 50L16 64L22 40L2 26H26L32 2Z"
            fill="#f4622a"
            opacity="0.7"
          />
        </svg>
      </div>

      {/* Text */}
      <div className="text-center animate-fade-in-up">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Extracting...</h2>
        <p className="text-sm text-gray-500">This may take a while</p>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5 mt-8">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-orange-500"
            style={{
              animation: `sparkle-float-delayed 1.2s ease-in-out infinite ${i * 0.2}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
