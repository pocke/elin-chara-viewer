'use client';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Link as MuiLink,
  Typography,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { NoPrefetchLink as Link } from '@/components/NoPrefetchLink';
import { GameVersion } from '@/lib/db';
import { useTranslation } from '@/lib/simple-i18n';
import { categoryTreeHeader, thingCategoryPath } from '@/lib/thingCategories';
import { ThingCategoryTreeNode } from '@/lib/thingPage';

interface ThingCategoryTreeProps {
  tree: ThingCategoryTreeNode[];
  version: GameVersion;
  // The category and its ancestors from the top, on a category page. They
  // are shown in the header and in bold in the tree.
  current?: { id: string; name: string }[];
}

const INDENT = 3;

export default function ThingCategoryTree({
  tree,
  version,
  current = [],
}: ThingCategoryTreeProps) {
  const { t, language } = useTranslation();
  const highlighted = new Set(current.map((category) => category.id));

  return (
    <Accordion sx={{ mb: 2 }}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography>
          {categoryTreeHeader(
            t.thing.category,
            current.map((category) => category.name)
          )}
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {tree.map((node) => (
            <Box
              component="li"
              key={node.id}
              sx={{ pl: node.depth * INDENT, py: 0.25 }}
            >
              <MuiLink
                component={Link}
                href={thingCategoryPath(language, version, node.id)}
                underline="hover"
                aria-current={
                  node.id === current[current.length - 1]?.id
                    ? 'page'
                    : undefined
                }
                sx={{
                  fontWeight: highlighted.has(node.id) ? 'bold' : undefined,
                }}
              >
                {node.name}
              </MuiLink>
            </Box>
          ))}
        </Box>
      </AccordionDetails>
    </Accordion>
  );
}
