import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import Landing from './Pages/Landing';

/** Used by scripts/build.mjs so search engines get the landing page as real HTML. */
export function renderLanding() {
  return renderToStaticMarkup(
    <ThemeProvider>
      <StaticRouter location="/">
        <Landing track={() => {}} />
      </StaticRouter>
    </ThemeProvider>
  );
}
