'use client';
import {
  Container,
  Typography,
  Box,
  Paper,
  Button,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
} from '@mui/material';
import {
  AutoAwesome as AbilityIcon,
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import { useTranslation } from '@/lib/simple-i18n';
import { useParams } from 'next/navigation';
import { NoPrefetchLink as Link } from '../../../../../components/NoPrefetchLink';
import { type ElementRow } from '@/lib/models/element';
import {
  Ability,
  abilityToSearchKey,
  type CharaAbilityRef,
} from '@/lib/models/ability';
import { Chara } from '@/lib/models/chara';
import type { AbilityCharaRef } from '@/lib/pageData';
import { GameVersion } from '@/lib/db';

interface AbilityDetailClientProps {
  elementRow: ElementRow;
  normalCharas: AbilityCharaRef[];
  partyCharas: AbilityCharaRef[];
  refs: CharaAbilityRef[];
  version: GameVersion;
}

export default function AbilityDetailClient({
  elementRow,
  normalCharas,
  partyCharas,
  refs,
  version,
}: AbilityDetailClientProps) {
  const ability = new Ability(version, elementRow);
  const { t, language } = useTranslation();

  const toCharas = (charaRefs: AbilityCharaRef[]) =>
    charaRefs.map(
      ({ row, variantElementAlias }) =>
        new Chara(version, row, variantElementAlias)
    );
  const normalList = toCharas(normalCharas);
  const partyList = toCharas(partyCharas);

  const params = useParams();
  const lang = params.lang as string;

  const attribute = ability.attribute();
  const parentAttribute = ability.parentAttribute();
  const abilityName = ability.name(language);
  const detail = ability.detail(language);

  // The charas pick the ability by one name and element in practice. The
  // search matches all the keys it is given, so only the first is used.
  const searchRef = refs[0];

  const charaChips = (charas: Chara[]) => (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
      {charas.map((character) => (
        <Link
          key={character.id}
          href={`/${lang}/${version}/charas/${character.id}`}
          passHref
          style={{ textDecoration: 'none' }}
        >
          <Chip
            label={character.normalizedName(language)}
            variant="outlined"
            clickable
            sx={{ cursor: 'pointer' }}
          />
        </Link>
      ))}
    </Box>
  );

  const searchButton = (party: boolean, label: string) => (
    <Button
      component={Link}
      href={`/${lang}/${version}/charas?abilities=${encodeURIComponent(
        abilityToSearchKey({ ...searchRef, party })
      )}`}
      variant="outlined"
      size="small"
    >
      {label.replace('{{abilityName}}', abilityName)}
    </Button>
  );

  const createRawDataTable = <T extends Record<string, unknown>>(
    title: string,
    row: T
  ) => {
    const filteredEntries = Object.entries(row).filter(
      ([key]) => key !== '__meta'
    );

    return (
      <Box sx={{ mb: 3 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
          {title}
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Key</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Value</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEntries.map(([key, value]) => (
                <TableRow key={key}>
                  <TableCell>{key}</TableCell>
                  <TableCell>
                    {value !== null && value !== undefined ? String(value) : ''}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    );
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4 }}>
        <Button
          component={Link}
          href={`/${lang}/${version}/abilities`}
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 3 }}
          variant="outlined"
        >
          {t.common.backToAbilities}
        </Button>

        <Paper elevation={2} sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <AbilityIcon sx={{ mr: 2, fontSize: 40 }} />
            <Typography variant="h3" component="h1">
              {abilityName}
            </Typography>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {detail && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.description}
                </Typography>
                <Typography variant="body1">{detail}</Typography>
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
                    sm: 'repeat(3, 1fr)',
                  },
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.ability.kind}
                  </Typography>
                  <Typography variant="body1">
                    {ability.kind() === 'spell'
                      ? t.ability.spell
                      : t.ability.ability}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.ability.attribute}
                  </Typography>
                  <Typography variant="body1">
                    {attribute ? attribute.name(language) : '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.ability.parentAttribute}
                  </Typography>
                  <Typography variant="body1">
                    {parentAttribute ? parentAttribute.name(language) : '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {ability.costType() === 'mp'
                      ? t.ability.baseMpCost
                      : t.ability.baseSpCost}
                  </Typography>
                  <Typography variant="body1">
                    {ability.baseCost() || '-'}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.ability.geneCost}
                  </Typography>
                  <Typography variant="body1">{ability.geneCost()}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.feat.geneSlot}
                  </Typography>
                  <Typography variant="body1">
                    {ability.usedGeneSlot() === -1
                      ? '-'
                      : ability.usedGeneSlot()}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.ability.canDropAsGene}
                  </Typography>
                  <Typography variant="body1">
                    {t.feat[ability.geneDrop()]}
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 3 }} />

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.ability.charactersWithAbility}
              </Typography>
              {normalList.length === 0 && partyList.length === 0 ? (
                <Typography variant="body1">{t.ability.none}</Typography>
              ) : (
                <>
                  {normalList.length > 0 && (
                    <>
                      {charaChips(normalList)}
                      {searchButton(
                        false,
                        t.ability.searchCharactersWithAbility
                      )}
                    </>
                  )}
                  {partyList.length > 0 && (
                    <Box sx={{ mt: normalList.length > 0 ? 3 : 0 }}>
                      <Typography
                        variant="subtitle1"
                        sx={{ fontWeight: 'bold', mb: 1 }}
                      >
                        {t.ability.partyHeading}
                      </Typography>
                      {charaChips(partyList)}
                      {searchButton(
                        true,
                        t.ability.searchCharactersWithPartyAbility
                      )}
                    </Box>
                  )}
                </>
              )}
            </Box>

            <Divider sx={{ my: 3 }} />

            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6" color="text.secondary">
                  {t.common.rawData}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                {createRawDataTable(t.common.abilityRawData, ability.row)}
              </AccordionDetails>
            </Accordion>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
