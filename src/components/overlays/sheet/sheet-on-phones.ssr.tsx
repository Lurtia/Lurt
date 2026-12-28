import type { Fixtures } from '../../../test/ssr-fixtures';
import { Modal, ModalContent } from '../modal';
import { SheetOnPhonesProvider } from './sheet-on-phones';

export const fixtures: Fixtures = {
  SheetOnPhonesProvider: () => (
    <SheetOnPhonesProvider>
      <Modal defaultOpen>
        <ModalContent title="Dialog" />
      </Modal>
    </SheetOnPhonesProvider>
  ),
};
