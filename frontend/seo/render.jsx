import { renderToStaticMarkup } from 'react-dom/server'
import { Route, Routes, StaticRouter } from 'react-router-dom'
import { Shell } from '../src/studio/Studio'
import Home from '../src/studio/Home'
import Capture from '../src/studio/Capture'
import { Opportunities } from '../src/studio/Portfolio'

// Render only public pages, always with a guest's empty workspace.
export function render(path) {
  return renderToStaticMarkup(
    <StaticRouter location={path}>
      <Routes>
        <Route element={<Shell scope="guest" />}>
          <Route index element={<Home />} />
          <Route path="capture" element={<Capture />} />
          <Route path="opportunities" element={<Opportunities />} />
        </Route>
      </Routes>
    </StaticRouter>,
  )
}
