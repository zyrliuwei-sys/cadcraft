import { createFileRoute } from '@tanstack/react-router';

import { staticPageRouteOptions } from '../-static-page';

export const Route = createFileRoute('/(pages)/tutorials/layers')(
  staticPageRouteOptions('tutorial-layers', '/tutorials/layers')
);
