import type { Fixtures } from '../../../test/ssr-fixtures';
import { Carousel } from './carousel';
import { CarouselSlide } from './carousel-slide';

const example = () => (
  <Carousel aria-label="Highlights">
    <CarouselSlide>One</CarouselSlide>
    <CarouselSlide>Two</CarouselSlide>
  </Carousel>
);

export const fixtures: Fixtures = { Carousel: example, CarouselSlide: example };
