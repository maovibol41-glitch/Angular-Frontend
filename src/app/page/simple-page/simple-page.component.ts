import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

/**
 * Generic placeholder page used for menu entries that have no real content yet.
 * The title comes from the route's `data.title`.
 */
@Component({
  selector: 'app-simple-page',
  templateUrl: './simple-page.component.html',
  styleUrl: './simple-page.component.scss',
})
export class SimplePageComponent {
  private readonly route = inject(ActivatedRoute);

  title = this.route.snapshot.data['title'] ?? 'Page';
}
