import { createFileRoute } from '@tanstack/react-router';

import { staticPageRouteOptions } from '../-static-page';

export const Route = createFileRoute('/(pages)/tutorials/hatch')(
  staticPageRouteOptions('tutorial-hatch', '/tutorials/hatch')
);
