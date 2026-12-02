import { createFileRoute } from '@tanstack/react-router';

import { staticPageRouteOptions } from '../-static-page';

export const Route = createFileRoute('/(pages)/tutorials/dxf-open')(
  staticPageRouteOptions('tutorial-dxf-open', '/tutorials/dxf-open')
);
