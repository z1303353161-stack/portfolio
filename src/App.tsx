import { Route, Routes } from 'react-router'

function Home() {
  return (
    <main className="mx-auto max-w-content px-5 py-24">
      <h1 className="text-4xl font-bold">赵颖涵的作品集</h1>
      <p className="mt-4 text-mist">脚手架已就绪：React 19 + TypeScript + Vite + Tailwind CSS v4。</p>
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
    </Routes>
  )
}
