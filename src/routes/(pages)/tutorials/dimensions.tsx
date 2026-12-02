import { createFileRoute } from '@tanstack/react-router';

import { staticPageRouteOptions } from '../-static-page';

export const Route = createFileRoute('/(pages)/tutorials/dimensions')(
  staticPageRouteOptions('tutorial-dimensions', '/tutorials/dimensions')
);
