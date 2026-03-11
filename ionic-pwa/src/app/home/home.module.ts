import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { HomePage } from './home.page';
import { HomePageRoutingModule } from './home-routing.module';
import { SplashScreenComponent } from '../components/splash-screen/splash-screen.component';
import { NewlineToBrPipe } from '../pipes/newline-to-br.pipe';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    HomePageRoutingModule
  ],
  declarations: [
    HomePage,
    SplashScreenComponent,
    NewlineToBrPipe
  ]
})
export class HomePageModule {}
