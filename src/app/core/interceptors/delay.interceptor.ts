import { HttpInterceptorFn } from '@angular/common/http';
import { switchMap, timer } from 'rxjs';

export const delayInterceptor: HttpInterceptorFn = (req, next) => {

  // let starttime = performance.now();
  // return timer(3000).pipe(
    // switchMap(()=>{
      // console.log('Time taken :' , ((performance.now() - starttime)/1000).toFixed(2));
      
      return next(req);
    // })
  // )
};
