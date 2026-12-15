/** @type {import('tailwindcss').Config} */
const palette = {
  orange: { 50:'#FFF4EF',100:'#FDE2D9',200:'#F9C3B3',300:'#F39A7C',400:'#EB6B48',500:'#E43D12',600:'#CF3713',700:'#B73217',800:'#8D2D1C',900:'#60261B',950:'#391A14' },
  pink: { 50:'#FFF5F6',100:'#FFE8EC',200:'#FFD0DA',300:'#FFB9C9',400:'#FFAABB',500:'#FFA2B6',600:'#F1859D',700:'#D96B84',800:'#AE536A',900:'#783A4B',950:'#48232E' },
  yellow: { 50:'#FFF9E8',100:'#FFF0C2',200:'#FBE08A',300:'#F4CC50',400:'#EFBD2D',500:'#EBB11D',600:'#D69D13',700:'#B7810F',800:'#8F6411',900:'#634813',950:'#3D2D10' },
  neutral: { 50:'#FAF9F6',100:'#F4F2ED',200:'#EBE9E1',300:'#D8D4C9',400:'#B7B1A5',500:'#8B857B',600:'#6F6A62',700:'#57524B',800:'#3F3B36',900:'#292622',950:'#191714' }
}

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: {
      navy: { 50:'#FAF9F6',100:'#F4F2ED',200:'#EBE9E1',500:'#8B857B',700:'#57524B',800:'#3F3B36',900:'#292622',950:'#191714' },
      brand: { 50:palette.orange[50],100:palette.orange[100],500:palette.orange[500],600:palette.orange[600],700:palette.orange[700] },
      blue: palette.orange,
      orange: palette.orange,
      red: palette.orange,
      indigo: palette.pink,
      rose: palette.pink,
      sky: palette.pink,
      pink: palette.pink,
      violet: palette.pink,
      fuchsia: palette.pink,
      amber: palette.yellow,
      yellow: palette.yellow,
      emerald: palette.yellow,
      green: palette.yellow,
      teal: palette.orange,
      slate: palette.neutral
    },
    boxShadow: { soft:'0 12px 35px rgba(62,34,28,.08)' }
  }},
  plugins:[]
}
