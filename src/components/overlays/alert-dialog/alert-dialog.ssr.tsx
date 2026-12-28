import type { Fixtures } from '../../../test/ssr-fixtures';
import { AlertDialog, AlertDialogContent, AlertDialogTrigger } from './alert-dialog';

const alertDialog = () => (
  <AlertDialog defaultOpen>
    <AlertDialogTrigger>Delete</AlertDialogTrigger>
    <AlertDialogContent tone="danger" title="Delete?" description="You cannot undo it." pending />
  </AlertDialog>
);

export const fixtures: Fixtures = {
  AlertDialog: alertDialog,
  AlertDialogContent: alertDialog,
  AlertDialogTrigger: alertDialog,
};
