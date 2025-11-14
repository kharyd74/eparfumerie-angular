import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GestionCommandes } from './gestion-commandes';

describe('GestionCommandes', () => {
  let component: GestionCommandes;
  let fixture: ComponentFixture<GestionCommandes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionCommandes]
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionCommandes);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
