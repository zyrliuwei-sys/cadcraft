import { createFileRoute } from '@tanstack/react-router';

import { staticPageRouteOptions } from '../-static-page';

export const Route = createFileRoute('/(pages)/tutorials/plot-to-pdf')(
  staticPageRouteOptions('tutorial-plot-to-pdf', '/tutorials/plot-to-pdf')
);
