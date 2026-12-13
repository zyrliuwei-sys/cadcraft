import { createFileRoute } from '@tanstack/react-router';

function redirectAdsTxt() {
  return Response.redirect('https://adstxt.creatorshouse.ai/23346632110', 301);
}

export const Route = createFileRoute('/ads.txt')({
  server: {
    handlers: {
      GET: redirectAdsTxt,
      HEAD: redirectAdsTxt,
    },
  },
});
