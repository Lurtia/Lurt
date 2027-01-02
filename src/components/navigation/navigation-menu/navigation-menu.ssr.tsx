import type { Fixtures } from '../../../test/ssr-fixtures';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuFeature,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from './navigation-menu';

const menu = () => (
  <NavigationMenu aria-label="Main" defaultValue="products">
    <NavigationMenuList>
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger>Products</NavigationMenuTrigger>
        {/* Kept mounted, so that the links are in the server's HTML. */}
        <NavigationMenuContent variant="featured" keepMounted>
          <NavigationMenuFeature href="#new">New</NavigationMenuFeature>
          <NavigationMenuLink href="#icons" description="Glyphs">
            Icons
          </NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
      <NavigationMenuItem>
        <NavigationMenuLink href="#pricing">Pricing</NavigationMenuLink>
      </NavigationMenuItem>
    </NavigationMenuList>
  </NavigationMenu>
);

export const fixtures: Fixtures = {
  NavigationMenu: menu,
  NavigationMenuContent: menu,
  NavigationMenuFeature: menu,
  NavigationMenuItem: menu,
  NavigationMenuLink: menu,
  NavigationMenuList: menu,
  NavigationMenuTrigger: menu,
};
