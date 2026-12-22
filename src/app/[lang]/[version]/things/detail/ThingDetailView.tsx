'use client';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Container,
  Divider,
  Paper,
  Typography,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon,
  Inventory2 as InventoryIcon,
} from '@mui/icons-material';
import { useEffect, useMemo } from 'react';
import RawDataTable from '@/components/RawDataTable';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { thingDetail } from '@/lib/thingPage';

interface ThingDetailViewProps {
  version: GameVersion;
  id: string;
}

// The thing tables of the version must be registered before this renders.
export default function ThingDetailView({ version, id }: ThingDetailViewProps) {
  const { t, language } = useTranslation();
  const detail = useMemo(
    () => thingDetail(version, id, language),
    [version, id, language]
  );
  const name = detail?.name;

  useEffect(() => {
    if (name) {
      document.title = `${name} - ${t.common.title}`;
    }
  }, [name, t.common.title]);

  const backButton = (
    <Button
      component={Link}
      href={`/${language}/${version}/things`}
      startIcon={<ArrowBackIcon />}
      sx={{ mb: 3 }}
      variant="outlined"
    >
      {t.common.backToThings}
    </Button>
  );

  if (!detail) {
    return (
      <Box sx={{ p: 3 }}>
        {backButton}
        <Alert severity="warning">{t.common.notFound}</Alert>
      </Box>
    );
  }

  const { info } = detail;
  const infoItems: [string, string][] = [
    [t.thing.category, info.categoryLabel],
    [t.thing.weight, info.weightText],
    [t.thing.material, info.materialName],
    [t.thing.value, info.value.toLocaleString()],
    [t.thing.level, `${info.level}`],
    [t.thing.chance, info.chance.toLocaleString()],
    ...(info.stats
      ? ([
          [t.thing.dmg, info.stats.dmg],
          [t.thing.hit, `${info.stats.hit}`],
          [t.thing.dv, `${info.stats.dv}`],
          [t.thing.pv, `${info.stats.pv}`],
          [t.thing.pen, `${info.stats.penetration}%`],
        ] satisfies [string, string][])
      : []),
  ];

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4 }}>
        {backButton}

        <Paper elevation={2} sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <InventoryIcon sx={{ mr: 2, fontSize: 40 }} />
            <Typography variant="h3" component="h1">
              {detail.name}
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {detail.statLines.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.stats}
                </Typography>
                {detail.statLines.map((line) => (
                  <Typography key={line} variant="body1">
                    {line}
                  </Typography>
                ))}
              </Box>
            )}

            {detail.flavor && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.flavorText}
                </Typography>
                <Typography variant="body1" sx={{ fontStyle: 'italic' }}>
                  {detail.flavor}
                </Typography>
              </Box>
            )}

            {detail.lines.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.description}
                </Typography>
                {detail.lines.map((line) => (
                  <Typography key={line} variant="body1">
                    {line}
                  </Typography>
                ))}
              </Box>
            )}

            {detail.enchants.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.thing.enchantsHeading}
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 3 }}>
                  {detail.enchants.map((enchant) => (
                    <Typography
                      component="li"
                      variant="body1"
                      key={enchant}
                      sx={{ mb: 0.5 }}
                    >
                      {enchant}
                    </Typography>
                  ))}
                </Box>
              </Box>
            )}

            <Divider sx={{ my: 3 }} />

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.basicInfo}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'repeat(2, 1fr)',
                    sm: 'repeat(4, 1fr)',
                  },
                  gap: 2,
                }}
              >
                {infoItems.map(([label, value]) => (
                  <Box key={label}>
                    <Typography variant="body2" color="text.secondary">
                      {label}
                    </Typography>
                    <Typography variant="body1">{value}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6" color="text.secondary">
                  {t.common.rawData}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <RawDataTable title={t.common.thingRawData} row={detail.raw} />
              </AccordionDetails>
            </Accordion>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
