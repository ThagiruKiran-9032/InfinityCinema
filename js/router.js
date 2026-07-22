let routesList = [];
let appContainer = null;
let currentActiveView = null;

export function initializeRouter(configuredRoutes, containerId = 'app-container') {
  routesList = configuredRoutes;
  appContainer = document.getElementById(containerId);
  window.addEventListener('hashchange', handleNavigation);
  handleNavigation();
}

function parseLocation() {
  const hash = window.location.hash.slice(1) || '/';
  const [pathPart, queryPart] = hash.split('?');
  return {
    path: pathPart,
    queryString: queryPart || ''
  };
}

function matchRoute(currentPath) {
  for (const route of routesList) {
    const routeRegexPath = route.path
      .replace(/\/:[^\/]+/g, '/([^/]+)')
      .replace(/\//g, '\\/');
      
    const regex = new RegExp(`^${routeRegexPath}$`);
    const match = currentPath.match(regex);
    
    if (match) {
      const paramNames = (route.path.match(/:[^\/]+/g) || []).map(p => p.slice(1));
      const params = {};
      paramNames.forEach((name, index) => {
        params[name] = match[index + 1];
      });
      return { route, params };
    }
  }
  return null;
}

async function handleNavigation() {
  const { path } = parseLocation();
  const match = matchRoute(path);

  if (!match) {
    window.location.hash = '#/';
    return;
  }

  const { route, params } = match;
  if (!appContainer) return;

  appContainer.classList.add('view-enter');
  await new Promise(resolve => setTimeout(resolve, 150));

  try {
    if (currentActiveView && typeof currentActiveView.destroy === 'function') {
      currentActiveView.destroy();
    }

    currentActiveView = route.view;
    let htmlContent = '';

    if (currentActiveView.templateUrl) {
      const cleanUrl = currentActiveView.templateUrl.replace(/^\.\//, '');
      const urlWithoutExt = cleanUrl.replace(/\.html$/, '');
      let response = null;

      // 1. Try standard path, 2. Extensionless path (for servers with clean URLs), 3. Relative path
      try { response = await fetch(cleanUrl); } catch (e) {}
      if (!response || !response.ok) {
        try { response = await fetch(urlWithoutExt); } catch (e) {}
      }
      if (!response || !response.ok) {
        try { response = await fetch(`./${cleanUrl}`); } catch (e) {}
      }

      if (!response || !response.ok) {
        throw new Error(`Failed to fetch page template: ${currentActiveView.templateUrl}`);
      }

      const rawText = await response.text();
      // Strip Live Server injected websocket code snippets from HTML template fragments
      htmlContent = rawText
        .replace(/<!-- Code injected by live-server -->[\s\S]*?<\/script>/gi, '')
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    } else if (typeof currentActiveView.render === 'function') {
      htmlContent = await currentActiveView.render(params);
    }

    appContainer.innerHTML = htmlContent;

    if (typeof currentActiveView.mount === 'function') {
      await currentActiveView.mount(params);
    }

    updateNavLinks(path);
    window.scrollTo(0, 0);

  } catch (error) {
    console.error('Routing Render Error:', error);
    const isFileProtocol = window.location.protocol === 'file:';
    appContainer.innerHTML = `
      <div class="container text-center glass-panel" style="margin: 80px auto; max-width: 600px; padding: 40px; border-radius: 16px;">
        <h2 style="color: var(--accent-danger); font-size: 1.8rem; font-weight: 800;">
          ${isFileProtocol ? 'Local Web Server Required' : 'Unable to Load Page'}
        </h2>
        <p style="color: var(--text-secondary); margin-top: 16px; line-height: 1.6;">
          ${isFileProtocol 
            ? 'Because Infinity Cinema uses modular ES scripts and dynamic HTML page templates, it must be served over an HTTP local server rather than opened directly as a file:// link.' 
            : 'We encountered an issue fetching the page template.'}
        </p>
        <div style="background: var(--bg-tertiary); padding: 20px; border-radius: 12px; margin-top: 24px; text-align: left; font-size: 0.9rem; border: 1px solid var(--glass-border);">
          <strong style="color: var(--text-primary);">How to run in VS Code:</strong>
          <ol style="margin-top: 10px; margin-left: 20px; color: var(--text-secondary); line-height: 1.7;">
            <li>Open VS Code Terminal (<code style="color: var(--accent-primary);">Ctrl + ~</code>)</li>
            <li>Run: <code style="color: var(--accent-primary);">npm start</code> (or <code style="color: var(--accent-primary);">python -m http.server 8080</code>)</li>
            <li>Open in browser: <code style="color: var(--accent-primary);">http://localhost:8080</code></li>
          </ol>
        </div>
        <a href="#/" class="btn btn-primary" style="margin-top: 24px;">Retry Loading</a>
      </div>
    `;
  }

  appContainer.classList.remove('view-enter');
  appContainer.classList.add('view-enter-active');
  setTimeout(() => {
    appContainer.classList.remove('view-enter-active');
  }, 300);
}

function updateNavLinks(path) {
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    const linkHash = link.getAttribute('href')?.slice(1);
    if (linkHash === '/' && path === '/') {
      link.classList.add('active');
    } else if (linkHash && linkHash !== '/' && path.startsWith(linkHash)) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

export class Router {
  constructor(routes, containerId = 'app-container') {
    initializeRouter(routes, containerId);
  }
}

export default Router;
