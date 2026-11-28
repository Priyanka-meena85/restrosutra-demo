import { use } from 'react';
import { CustomerMenuExperience } from '@/components/menu/CustomerMenuExperience';

export default function RestaurantMenuPage({
  params,
}: {
  params: Promise<{ restaurantSlug: string }>;
}) {
  const { restaurantSlug } = use(params);
  // Map restaurant slug to its flagship branch by default, allowing live branch switching
  const initialBranchSlug =
    restaurantSlug === 'spice-garden' ? 'purani-branch' : restaurantSlug;

  return (
    <CustomerMenuExperience
      branchSlug={initialBranchSlug}
      tableNum={1}
      allowBranchSwitch={true}
    />
  );
}
