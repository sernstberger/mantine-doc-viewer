import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useRef, useState } from 'react';
import { DocViewer, useDocViewer } from '../index';
import {
  createMarkupExtension,
  DocViewerMarkupBar,
  DocViewerMarkupButton,
  saveMarkup,
  setMarkupTool,
  type DocViewerMark,
} from '../markup';
import { pdfConsole } from '../test-utils/pdf-console';

export default { title: 'DocViewerMarkup', parameters: pdfConsole };

export function Usage() {
  const [marks, setMarks] = useState<DocViewerMark[]>([]);

  return (
    <Stack p={40} gap="sm">
      <Text size="sm">
        {marks.length} {marks.length === 1 ? 'mark' : 'marks'}
      </Text>
      <DocViewer
        src="/sample.pdf"
        extensions={[createMarkupExtension({ onChange: setMarks })]}
        h={600}
      />
    </Stack>
  );
}

export function StoreApi() {
  const [store] = useDocViewer();
  const [saved, setSaved] = useState('Nothing saved yet');

  return (
    <Stack p={40} gap="sm">
      <Group gap="xs">
        <Button size="xs" variant="default" onClick={() => setMarkupTool('highlight', store)}>
          Highlight
        </Button>
        <Button size="xs" variant="default" onClick={() => setMarkupTool(null, store)}>
          Put the tool down
        </Button>
        <Button size="xs" variant="default" onClick={() => saveMarkup(store)}>
          Save
        </Button>
        <Text size="sm">{saved}</Text>
      </Group>
      <DocViewer
        src="/sample.pdf"
        store={store}
        extensions={[
          createMarkupExtension({
            onDocumentChange: (bytes, { pages }) =>
              setSaved(`${bytes.length} bytes, marks on pages ${pages.join(', ')}`),
          }),
        ]}
        h={600}
      />
    </Stack>
  );
}

export function Composition() {
  return (
    <div style={{ padding: 40 }}>
      <DocViewer.Root
        src="/sample.pdf"
        extensions={[createMarkupExtension({ tools: ['highlight', 'text', 'rectangle'] })]}
        h={600}
      >
        <DocViewer.Toolbar>
          <DocViewer.PageControls />
          <DocViewer.ZoomControls />
          <DocViewerMarkupButton />
        </DocViewer.Toolbar>
        <DocViewerMarkupBar />
        <DocViewer.Main>
          <DocViewer.Pages />
        </DocViewer.Main>
      </DocViewer.Root>
    </div>
  );
}

export function InModal() {
  const [opened, setOpened] = useState(true);
  const [saved, setSaved] = useState(0);
  const release = useRef<() => void>(undefined);

  return (
    <Modal opened={opened} onClose={() => setOpened(false)} size="xl" title="Contract">
      <Group gap="xs" mb="sm">
        <Button size="xs" variant="default" onClick={() => release.current?.()}>
          Finish
        </Button>
        <Text size="sm">Saved {saved} times</Text>
      </Group>
      <DocViewer
        src="/sample.pdf"
        extensions={[
          createMarkupExtension({
            defaultValue: [
              { type: 'pen', id: 'p', page: 1, color: '#000', width: 2, strokes: [[[10, 10]]] },
            ],
            onDocumentChange: async () => {
              await new Promise<void>((resolve) => (release.current = resolve));
              setSaved((count) => count + 1);
            },
          }),
        ]}
        h={500}
      />
    </Modal>
  );
}
