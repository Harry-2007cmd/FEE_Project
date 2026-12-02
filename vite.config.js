import { defineConfig } from 'vite';

const reactPagePath = /^\/(?:trainers|coaches|coach|courses|course|lesson|tools|planner|profile|pricing|login|signup|load)\.html(?:\?|$)/;
function routeLegacyPageUrls() {
  return {
    name: 'flexform-react-page-routes',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url && reactPagePath.test(request.url)) request.url = request.url.replace(/^\/[^?]+/, '/index.html');
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url && reactPagePath.test(request.url)) request.url = request.url.replace(/^\/[^?]+/, '/index.html');
        next();
      });
    },
  };
}

export default defineConfig({ plugins: [routeLegacyPageUrls()] });
