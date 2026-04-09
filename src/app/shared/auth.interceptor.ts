import { HttpInterceptorFn } from '@angular/common/http';

import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.includes('/api/admin/')) {
    return next(req);
  }

  const token = localStorage.getItem('adminToken') || environment.adminToken;

  if (!token) {
    return next(req);
  }

  const clonedReq = req.clone({
    setHeaders: {
      'X-Admin-Token': token,
    },
  });

  return next(clonedReq);
};
