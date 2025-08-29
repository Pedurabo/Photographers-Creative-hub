/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{html,js,svelte,ts}'],
  theme: {
    extend: {
      colors: {
        galaxy: {
          primary: '#4a90e2',
          secondary: '#7b68ee',
          accent: '#00d4ff',
          dark: '#0a0a1a',
          darker: '#000011',
          light: '#1a1a2e',
          glow: '#00d4ff',
          text: '#ffffff',
          'text-dim': '#b8c5d6'
        }
      },
      animation: {
        'twinkle': 'twinkle 4s infinite',
        'nebula-float': 'nebula-float 20s infinite ease-in-out',
        'galaxy-move': 'galaxy-move 20s linear infinite'
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.3', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.3)' }
        },
        'nebula-float': {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)', opacity: '0.1' },
          '33%': { transform: 'translate(20px, -30px) scale(1.1)', opacity: '0.15' },
          '66%': { transform: 'translate(-15px, 20px) scale(0.9)', opacity: '0.08' }
        },
        'galaxy-move': {
          '0%': { transform: 'translateY(0px)' },
          '100%': { transform: 'translateY(-100px)' }
        }
      }
    }
  },
  plugins: []
};
