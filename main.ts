import '@angular/localize/init';
import 'zone.js';
import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { bootstrapApplication } from '@angular/platform-browser';
import { of } from 'rxjs';
import { PerformanceCardComponent } from '../../src/app/shared/components/performance-card/performance-card.component';
import { PrometheusService } from '../../src/app/shared/api/prometheus.service';

@Component({selector:'cd-root', standalone:true, imports:[PerformanceCardComponent], template:'<cd-performance-card />'})
class ReviewHost {}
bootstrapApplication(ReviewHost,{providers:[DatePipe,{provide:PrometheusService,useValue:{
  lastHourDateObject:{start:0,end:3600,step:14},
  getRangeQueriesData:()=>of((window as any).reviewResponse)
}}]}).catch(console.error);
