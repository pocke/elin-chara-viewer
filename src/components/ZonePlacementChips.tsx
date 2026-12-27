'use client';
import { Box, Chip } from '@mui/material';
import {
  ThingPlacement,
  ZonePlacement,
  zonePlacementLabel,
} from '@/lib/models/zoneChara';
import { useTranslation } from '@/lib/simple-i18n';

export default function ZonePlacementChips({
  placements,
}: {
  placements: (ZonePlacement &
    Partial<Pick<ThingPlacement, 'material' | 'hidden'>>)[];
}) {
  const { t, language } = useTranslation();

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
      {placements.map((placement) => {
        const { zoneId, lv, festival, material, hidden } = placement;
        return (
          <Chip
            key={[zoneId, lv, festival, material?.alias, hidden].join('/')}
            label={zonePlacementLabel(placement, language, t.common)}
            variant="outlined"
            size="small"
          />
        );
      })}
    </Box>
  );
}
