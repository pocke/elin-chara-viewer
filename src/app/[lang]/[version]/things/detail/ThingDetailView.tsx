'use client';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Container,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useEffect, useMemo } from 'react';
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

  if (!detail) {
    return (
      <Container maxWidth="md">
        <Box sx={{ my: 4 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            {t.thing.notFound}
          </Alert>
          <Link href={`/${language}/${version}/things`}>
            {t.thing.backToThings}
          </Link>
        </Box>
      </Container>
    );
  }

  const rawRows: [string, string | number][] = [
    [t.common.id, detail.raw.id],
    [t.thing.level, detail.raw.level],
    [t.thing.value, detail.raw.value],
    [t.thing.chance, detail.raw.chance],
    [t.thing.quality, detail.raw.quality],
    [t.thing.tag, detail.raw.tag],
    [t.thing.trait, detail.raw.trait],
    [t.thing.components, detail.raw.components],
    [t.thing.factory, detail.raw.factory],
    [t.thing.dice, detail.raw.dice],
  ];

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4 }}>
        <Link href={`/${language}/${version}/things`}>
          {t.thing.backToThings}
        </Link>

        <Typography variant="h3" component="h1" sx={{ mt: 1, mb: 2 }}>
          {detail.name}
          <Typography
            component="span"
            variant="h5"
            color="text.secondary"
            sx={{ ml: 2 }}
          >
            {detail.weightText}
          </Typography>
        </Typography>

        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
          {detail.equipmentStats && (
            <Box sx={{ mb: 2 }}>
              <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                {detail.equipmentStats.map((stat) => (
                  <Typography key={stat.label}>
                    {stat.label}: {stat.value}
                  </Typography>
                ))}
              </Box>
              {detail.baseValuesOnly && (
                <Typography variant="caption" color="text.secondary">
                  {t.thing.baseValuesNote}
                </Typography>
              )}
            </Box>
          )}
          {detail.statLines.map((line) => (
            <Typography key={line}>{line}</Typography>
          ))}
          {detail.flavor && (
            <Typography sx={{ fontStyle: 'italic', my: 1 }}>
              {detail.flavor}
            </Typography>
          )}
          {detail.lines.map((line) => (
            <Typography key={line}>{line}</Typography>
          ))}
          {detail.enchants.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" component="h2">
                {t.thing.enchantsHeading}
              </Typography>
              <Box component="ul" sx={{ m: 0, pl: 3 }}>
                {detail.enchants.map((enchant) => (
                  <li key={enchant}>{enchant}</li>
                ))}
              </Box>
            </Box>
          )}
        </Paper>

        <Accordion>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography component="h2">{t.thing.rawData}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Table size="small">
              <TableBody>
                {rawRows.map(([label, value]) => (
                  <TableRow key={label}>
                    <TableCell component="th" scope="row">
                      {label}
                    </TableCell>
                    <TableCell>{value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccordionDetails>
        </Accordion>
      </Box>
    </Container>
  );
}
