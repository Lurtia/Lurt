import {
  Accordion,
  AccordionItem,
  Button,
  buttonVariants,
  cn,
  Modal,
  ModalContent,
  ModalTrigger,
  Select,
  TextField,
  ToastProvider,
  useToastManager,
  type ButtonProps,
  type SelectOptions,
} from '@lurtia/lurt';
import { createRef } from 'react';

const options: SelectOptions = [{ value: 'pl', label: 'Poland' }];
const ref = createRef<HTMLButtonElement>();
const save: ButtonProps = { variant: 'primary', size: 'sm', children: 'Save' };

function Notify() {
  const toasts = useToastManager();
  return (
    <Button variant="secondary" onClick={() => toasts.add({ title: 'Saved' })}>
      Notify
    </Button>
  );
}

export function App() {
  return (
    <ToastProvider>
      <main style={{ display: 'grid', gap: 16, padding: 16, justifyItems: 'start' }}>
        <Button {...save} ref={ref} />
        <a className={cn(buttonVariants({ variant: 'outline' }), 'underline')} href="#docs">
          Docs
        </a>
        <TextField label="Name" />
        <Select label="Country" options={options} />
        <Accordion>
          <AccordionItem value="a" title="Question">
            Answer
          </AccordionItem>
        </Accordion>
        <Modal>
          <ModalTrigger>Open dialog</ModalTrigger>
          <ModalContent title="Delete project">Body</ModalContent>
        </Modal>
        <Notify />
      </main>
    </ToastProvider>
  );
}
