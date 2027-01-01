import { useMemo } from 'react';
import { Icon } from '@iconify/react';
import { ActionIcon, Button, Group, NumberInput, Paper, Select, Text } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useViewportSize } from '@mantine/hooks';
import { fetchNui } from '../../utils/fetchNui';
import { ICONS } from '../HudParts';
import classes from '../WarStatUi.module.css';

type Props = {
  zones: SelectOption[];
  gangs: SelectOption[];
};

function CreateWar({ zones, gangs }: Props) {
  const { width, height } = useViewportSize();

  const form = useForm({
    mode: 'controlled',
    initialValues: {
      zone: '',
      defenderGang: '',
      attackerGang: '',
      warTime: 0,
    },

    validate: {
      zone: (value) => (value ? null : 'Zone is required'),
      defenderGang: (value) => (value ? null : 'Defender Gang is required'),
      attackerGang: (value, values) => {
        if (!value) return 'Attacker Gang is required';
        return value === values.defenderGang ? 'Attacker and defender must be different' : null;
      },
      warTime: (value) => (value > 0 ? null : 'War time must be greater than 0'),
    },
  });

  // 1. Sort Gangs in Ascending order by label
  const sortedGangs = useMemo(() => {
    return [...gangs].sort((a, b) => a.label.localeCompare(b.label));
  }, [gangs]);

  // 2. Determine Attacker options (disable the one selected in Defender)
  const attackerGangs = useMemo(() => {
    return sortedGangs.map((gang) => ({
      ...gang,
      disabled: gang.value === form.values.defenderGang,
    }));
  }, [sortedGangs, form.values.defenderGang]);

  return (
    <div
      style={{
        width,
        height,
        position: 'fixed',
        inset: 0,
        zIndex: 200, // above the HUD boxes, below the Select dropdowns (300)
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Paper className={classes.form} w={400} radius="lg" p="xl">
        <Group justify="space-between" mb="md">
          <Group gap="xs">
            <Icon
              icon={ICONS.swords}
              width="1.5rem"
              height="1.5rem"
              color="var(--mantine-primary-color-filled)"
            />
            <Text fz={26} fw={600} lh={1}>
              Create war
            </Text>
          </Group>
          <ActionIcon
            size="md"
            variant="subtle"
            color="gray"
            aria-label="Close"
            onClick={() => fetchNui('hide-create-war-ui')}
          >
            <Icon icon={ICONS.close} width="1.25rem" height="1.25rem" />
          </ActionIcon>
        </Group>

        <form
          onSubmit={form.onSubmit((values) => {
            fetchNui('createWar', values);
            form.reset();
          })}
        >
          <Select
            searchable
            withAsterisk
            label="Zone"
            placeholder="Select zone"
            data={zones}
            key={form.key('zone')}
            {...form.getInputProps('zone')}
            mb="sm"
          />

          <Select
            searchable
            withAsterisk
            className={classes.defender}
            label="Defender Gang"
            placeholder="Select defender gang"
            data={sortedGangs} // Using sorted list
            {...form.getInputProps('defenderGang')}
            onChange={(val) => {
              form.setFieldValue('defenderGang', val ?? '');
              if (val === form.values.attackerGang) {
                form.setFieldValue('attackerGang', '');
              }
            }}
            mb="sm"
          />

          <Select
            searchable
            withAsterisk
            className={classes.attacker}
            label="Attacker Gang"
            placeholder="Select attacker gang"
            data={attackerGangs}
            {...form.getInputProps('attackerGang')}
            value={form.values.attackerGang || null} // Select clears its text only on null
            mb="sm"
          />
          <NumberInput
            withAsterisk
            label="War Time (minutes)"
            placeholder="Enter war time"
            key={form.key('warTime')}
            {...form.getInputProps('warTime')}
          />

          <Button type="submit" fullWidth mt="xl">
            Start war
          </Button>
        </form>
      </Paper>
    </div>
  );
}

export default CreateWar;
