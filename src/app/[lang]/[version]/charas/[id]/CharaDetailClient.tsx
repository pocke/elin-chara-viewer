'use client';
import {
  Container,
  Typography,
  Box,
  Paper,
  Chip,
  Button,
  Divider,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Person as PersonIcon,
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import { useTranslation } from '@/lib/simple-i18n';
import { useParams } from 'next/navigation';
import { NoPrefetchLink as Link } from '../../../../../components/NoPrefetchLink';
import { abilityDisplayName, resolveAbility } from '@/lib/models/ability';
import { Chara, type CharaRow } from '@/lib/models/chara';
import { GameVersion } from '@/lib/db';
import {
  ElementAttacks,
  elementByAlias,
  resistanceElements,
} from '@/lib/models/element';
import ResistanceBarChart from '@/components/ResistanceBarChart';
import {
  ElementSourceSection,
  SourcedValue,
  elementTooltipSlotProps,
} from '@/components/ElementSources';
import {
  ZonePlacement,
  zoneFloorLabel,
  zonePlacementName,
} from '@/lib/models/zoneChara';
import CharaHistory from './CharaHistory';
import { getContrastColor } from '@/lib/colorUtils';
import {
  filterGeneralSkills,
  filterCraftSkills,
  filterCombatSkills,
  filterWeaponSkills,
  sortSkills,
  calcBasePotential,
  totalPower,
  ElementWithPower,
} from '@/lib/elementable';

interface CharaDetailClientProps {
  charaRow: CharaRow;
  variantElement: ElementAttacks | null;
  version: GameVersion;
  versionName: string;
  placements: ZonePlacement[] | null;
}

export default function CharaDetailClient({
  charaRow,
  variantElement,
  version,
  versionName,
  placements,
}: CharaDetailClientProps) {
  const chara = new Chara(version, charaRow, variantElement);
  const { t, language } = useTranslation();

  const params = useParams();
  const lang = params.lang as string;

  const feats = chara.feats();
  const negations = chara.negations();
  const allElements = chara.elements();
  const generalSkills = sortSkills(filterGeneralSkills(allElements));
  const craftSkills = sortSkills(filterCraftSkills(allElements));
  const combatSkills = sortSkills(filterCombatSkills(allElements));
  const weaponSkills = sortSkills(filterWeaponSkills(allElements));
  const hasAnySkills =
    generalSkills.length > 0 ||
    craftSkills.length > 0 ||
    combatSkills.length > 0 ||
    weaponSkills.length > 0;
  const others = chara.others();
  const figures = chara.race.figures();
  const bodyPartsOrder = [
    'hand',
    'head',
    'torso',
    'back',
    'waist',
    'arm',
    'foot',
    'neck',
    'finger',
  ];
  const totalBodyParts = chara.race.totalBodyParts();
  const abilities = chara.abilities();
  const [actualGeneSlot, origGeneSlot] = chara.geneSlot();

  const elementsByAlias = new Map(
    allElements.map((elementWithPower) => [
      elementWithPower.element.alias,
      elementWithPower,
    ])
  );

  const resistances = resistanceElements(version).map((element) => {
    const elementWithPower = elementsByAlias.get(element.alias);
    return {
      value: elementWithPower ? totalPower(elementWithPower) : 0,
      element: element,
      sources: elementWithPower?.sources ?? [],
    };
  });

  const renderElementChips = (
    elements: ElementWithPower[],
    options?: { isSkill?: boolean }
  ) => {
    return elements.map((elementWithPower, index) => {
      const element = elementWithPower.element;
      const featName = element.name(language);
      const isFeat = element.isFeat();
      const power = totalPower(elementWithPower);

      // スキルの場合はベース潜在を表示（100の場合は省略）、それ以外はパワー値を表示
      let displayValue: string;
      if (options?.isSkill) {
        const basePotential = calcBasePotential(elementWithPower);
        displayValue = basePotential !== 100 ? ` (${basePotential})` : '';
      } else {
        displayValue = power !== 1 ? ` (${power})` : '';
      }

      const chipElement = (
        <Chip
          label={`${featName}${displayValue}`}
          variant="outlined"
          size="small"
          clickable={isFeat}
          sx={{
            cursor: isFeat ? 'pointer' : 'default',
            borderColor: element.getColor(),
            color: element.getColor(),
            '&:hover': isFeat
              ? {
                  backgroundColor: element.getColor() + '20',
                  borderColor: element.getColor(),
                  '& .MuiChip-label': {
                    color: element.getColor(),
                  },
                }
              : {},
          }}
        />
      );

      return (
        <Tooltip
          key={index}
          title={createFeatTooltipContent(
            elementWithPower,
            options?.isSkill ? 'potential' : 'power'
          )}
          arrow
          placement="top"
          slotProps={elementTooltipSlotProps}
        >
          {isFeat ? (
            <Link
              href={`/${lang}/${version}/feats/${element.alias}`}
              style={{ textDecoration: 'none' }}
            >
              {chipElement}
            </Link>
          ) : (
            chipElement
          )}
        </Tooltip>
      );
    });
  };

  const createRawDataTable = <T extends Record<string, unknown>>(
    title: string,
    row: T
  ) => {
    // Filter out __meta field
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

  const createFeatTooltipContent = (
    elementWithPower: ElementWithPower,
    mode: 'power' | 'potential'
  ) => {
    const element = elementWithPower.element;
    const power = totalPower(elementWithPower);
    const featName = element.name(language);
    const detail = element.detail(language);
    const textPhase = element.textPhase(language);
    const textExtra = element.textExtra(language);

    const potential = calcBasePotential(elementWithPower);
    const headerValue =
      mode === 'potential'
        ? potential !== 100
          ? potential
          : null
        : power > 1
          ? power
          : null;

    const subElements = element.subElements().map((sub) => ({
      element: sub.element,
      power: Math.floor(power * sub.coefficient),
    }));

    return (
      <Box sx={{ maxWidth: 300 }}>
        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
          {featName}
          {headerValue !== null ? ` (${headerValue})` : ''}
        </Typography>
        {detail && (
          <Typography variant="body2" sx={{ mb: 1 }}>
            {detail}
          </Typography>
        )}
        {textPhase && (
          <Typography variant="body2" sx={{ mb: 1, fontStyle: 'italic' }}>
            {textPhase}
          </Typography>
        )}
        {(textExtra || subElements.length > 0) && (
          <Box component="ul" sx={{ m: 0, pl: 2, listStyleType: 'disc' }}>
            {textExtra &&
              textExtra.split(',').map((item: string, index: number) => (
                <Typography
                  component="li"
                  variant="body2"
                  key={`text-${index}`}
                  sx={{ mb: 0.5 }}
                >
                  {item.trim()}
                </Typography>
              ))}
            {subElements.map((sub, subIndex: number) => (
              <Typography
                component="li"
                variant="body2"
                key={`sub-${subIndex}`}
                sx={{ mb: 0.5 }}
              >
                {sub.element.name(language)} {sub.power > 0 ? '+' : ''}
                {sub.power}
              </Typography>
            ))}
          </Box>
        )}
        {elementWithPower.sources.length > 0 && (
          <ElementSourceSection
            sources={elementWithPower.sources}
            mode={mode}
            locale={language}
          />
        )}
      </Box>
    );
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 4 }}>
        <Button
          component={Link}
          href={`/${lang}/${version}/charas`}
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 3 }}
          variant="outlined"
        >
          {t.common.backToCharacters}
        </Button>

        <Paper elevation={2} sx={{ p: 4 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
            <PersonIcon sx={{ mr: 2, fontSize: 40 }} />
            <Box>
              <Box
                sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}
              >
                <Typography variant="h3" component="h1">
                  {chara.normalizedName(language)}
                </Typography>
                {chara.mainElement && (
                  <Chip
                    label={chara.mainElement.name(language)}
                    variant="filled"
                    size="medium"
                    sx={{
                      fontSize: '1rem',
                      fontWeight: 'bold',
                      height: '32px',
                      backgroundColor: chara.mainElement.getColor(),
                      color: getContrastColor(chara.mainElement.getColor()),
                      '&:hover': {
                        backgroundColor: chara.mainElement.getColor(),
                        opacity: 0.8,
                      },
                    }}
                  />
                )}
              </Box>
            </Box>
          </Box>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 2,
              }}
            >
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.race}
                </Typography>
                <Typography variant="body1">
                  {chara.race.name(language)}
                </Typography>
              </Box>
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.job}
                </Typography>
                <Typography variant="body1">
                  {chara.job().name(language)}
                </Typography>
              </Box>
            </Box>

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.level}
              </Typography>
              <Typography variant="body1">{chara.level()}</Typography>
            </Box>

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.geneSlot}
              </Typography>
              <Typography variant="body1">
                {actualGeneSlot}
                {actualGeneSlot !== origGeneSlot && (
                  <span style={{ color: 'text.secondary' }}>
                    {' '}
                    ({origGeneSlot})
                  </span>
                )}
              </Typography>
            </Box>

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.primaryAttributes}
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
                {chara.primaryAttributes().map((attr) => {
                  const element = elementByAlias(version, attr.alias)!;
                  const displayName = element.name(language);
                  return (
                    <Box key={attr.alias}>
                      <Typography variant="body2" color="text.secondary">
                        {displayName}
                      </Typography>
                      <SourcedValue
                        elementWithPower={elementsByAlias.get(attr.alias)}
                        locale={language}
                      >
                        {attr.value}
                      </SourcedValue>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.stats}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.life}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('life')}
                    locale={language}
                  >
                    {chara.life()}
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.mana}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('mana')}
                    locale={language}
                  >
                    {chara.mana()}
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.speed}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('SPD')}
                    locale={language}
                  >
                    {chara.speed()}
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.vigor}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('vigor')}
                    locale={language}
                  >
                    {chara.vigor()}
                  </SourcedValue>
                </Box>
              </Box>
            </Box>

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.defenseStats}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.dv}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('DV')}
                    locale={language}
                  >
                    {chara.dv()}
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.pv}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('PV')}
                    locale={language}
                  >
                    {chara.pv()}
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.pdr}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('PDR')}
                    locale={language}
                  >
                    {chara.pdr()}%
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.edr}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('EDR')}
                    locale={language}
                  >
                    {chara.edr()}%
                  </SourcedValue>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.ep}
                  </Typography>
                  <SourcedValue
                    elementWithPower={elementsByAlias.get('evasionPerfect')}
                    locale={language}
                  >
                    {chara.ep()}
                  </SourcedValue>
                </Box>
              </Box>
            </Box>

            <ResistanceBarChart resistances={resistances} locale={language} />

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.bodyParts} ({totalBodyParts})
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {bodyPartsOrder.map((part) => {
                  const count = figures[part as keyof typeof figures];
                  return (
                    <Chip
                      key={part}
                      label={`${t.common[part as keyof typeof t.common]} (${count})`}
                      variant={count > 0 ? 'outlined' : 'filled'}
                      size="medium"
                      color={count > 0 ? 'info' : 'default'}
                      sx={count === 0 ? { opacity: 0.5 } : {}}
                    />
                  );
                })}
              </Box>
            </Box>

            {feats.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.feats}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {renderElementChips(feats)}
                </Box>
              </Box>
            )}

            {negations.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.statusResistances}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {negations.map((negation, index) => {
                    const element = negation.element;
                    const negationName = element.name(language);
                    const power = totalPower(negation);

                    return (
                      <Box
                        key={index}
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 0.5,
                        }}
                      >
                        <Tooltip
                          title={
                            <Box>
                              <Typography
                                variant="subtitle2"
                                sx={{ fontWeight: 'bold' }}
                              >
                                {negationName}
                              </Typography>
                              <ElementSourceSection
                                sources={negation.sources}
                                mode="power"
                                locale={language}
                              />
                            </Box>
                          }
                          arrow
                          placement="top"
                          slotProps={elementTooltipSlotProps}
                        >
                          <Chip
                            label={`${negationName}${power > 1 ? ` (${power})` : ''}`}
                            variant="outlined"
                            size="small"
                            sx={{
                              borderColor: element.getColor(),
                              color: element.getColor(),
                              '&:hover': {
                                backgroundColor: element.getColor() + '20',
                                borderColor: element.getColor(),
                              },
                            }}
                          />
                        </Tooltip>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            )}

            {hasAnySkills && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.skillsWithPotential}
                </Typography>
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                    pl: 2,
                  }}
                >
                  {generalSkills.length > 0 && (
                    <Box>
                      <Typography
                        variant="body1"
                        color="text.secondary"
                        gutterBottom
                      >
                        {t.common.skillsGeneral}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {renderElementChips(generalSkills, { isSkill: true })}
                      </Box>
                    </Box>
                  )}

                  {craftSkills.length > 0 && (
                    <Box>
                      <Typography
                        variant="body1"
                        color="text.secondary"
                        gutterBottom
                      >
                        {t.common.skillsCraft}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {renderElementChips(craftSkills, { isSkill: true })}
                      </Box>
                    </Box>
                  )}

                  {combatSkills.length > 0 && (
                    <Box>
                      <Typography
                        variant="body1"
                        color="text.secondary"
                        gutterBottom
                      >
                        {t.common.skillsCombat}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {renderElementChips(combatSkills, { isSkill: true })}
                      </Box>
                    </Box>
                  )}

                  {weaponSkills.length > 0 && (
                    <Box>
                      <Typography
                        variant="body1"
                        color="text.secondary"
                        gutterBottom
                      >
                        {t.common.skillsWeapon}
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {renderElementChips(weaponSkills, { isSkill: true })}
                      </Box>
                    </Box>
                  )}
                </Box>
              </Box>
            )}

            {others.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.otherElements}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {renderElementChips(others)}
                </Box>
              </Box>
            )}

            {abilities.length > 0 && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.abilities}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                  {abilities.map((ability, index) => {
                    const abilityName = abilityDisplayName(
                      version,
                      ability,
                      language
                    );
                    const displayLabel = `${abilityName}${ability.party ? ` (${t.common.range})` : ''}`;
                    const resolved = resolveAbility(version, ability);

                    const chip = (
                      <Chip
                        key={index}
                        label={displayLabel}
                        variant="outlined"
                        size="small"
                        color="primary"
                        clickable={!!resolved}
                      />
                    );

                    return resolved ? (
                      <Link
                        key={index}
                        href={`/${lang}/${version}/abilities/${resolved.alias}`}
                        style={{ textDecoration: 'none' }}
                      >
                        {chip}
                      </Link>
                    ) : (
                      chip
                    );
                  })}
                </Box>
              </Box>
            )}

            {placements && (
              <Box>
                <Typography variant="h6" color="text.secondary" gutterBottom>
                  {t.common.initialPlacement}
                </Typography>
                {placements.length === 0 ? (
                  <Typography variant="body1">
                    {t.common.initialPlacementNone}
                  </Typography>
                ) : (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {placements.map((placement) => (
                      <Chip
                        key={`${placement.zoneId}/${placement.lv}/${placement.festival}`}
                        label={[
                          zonePlacementName(placement, language),
                          placement.lv !== 0 &&
                            zoneFloorLabel(t.common, placement.lv),
                          placement.festival && `[${t.common.festival}]`,
                          placement.count > 1 && `×${placement.count}`,
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        variant="outlined"
                        size="small"
                      />
                    ))}
                  </Box>
                )}
              </Box>
            )}

            <Box>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                {t.common.tactics}
              </Typography>
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 2,
                }}
              >
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsName}
                  </Typography>
                  <Typography variant="h6">
                    {chara.tactics().name(language)}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsDistance}
                  </Typography>
                  <Typography variant="h6">
                    {chara.tacticsDistance()}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsMoveFrequency}
                  </Typography>
                  <Typography variant="h6">
                    {chara.tacticsMoveFrequency()}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsParty}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().party}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsTaunt}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().taunt}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsMelee}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().melee}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsRange}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().range}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsSpell}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().spell}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsHeal}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().heal}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsSummon}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().summon}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsBuff}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().buff}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsDebuff}
                  </Typography>
                  <Typography variant="h6">{chara.tactics().debuff}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" color="text.secondary">
                    {t.common.tacticsPartyBuff}
                  </Typography>
                  <Typography variant="h6">
                    {chara.tactics().usesPartyBuff()
                      ? t.common.yes
                      : t.common.no}
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Divider sx={{ my: 3 }} />

            <CharaHistory
              charaKey={chara.id}
              version={version}
              versionName={versionName}
            />

            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="h6" color="text.secondary">
                  {t.common.rawData}
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                {createRawDataTable(t.common.charaRawData, charaRow)}
                {createRawDataTable(t.common.raceRawData, chara.race.row)}
                {createRawDataTable(t.common.jobRawData, chara.job().row)}
                {createRawDataTable(
                  t.common.tacticsRawData,
                  chara.tactics().row
                )}
              </AccordionDetails>
            </Accordion>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
