import * as React from 'react';
import { b as IntegrationDef } from '../../../../definition-ELfpJZ_a.js';
import { I as IntegrationDetailDto } from '../../../../dto-Cl-HaLTZ.js';
import '../../../../crons-C8xbExL1.js';
import '../../../../schedule-nqa7kdJS.js';
import '../../../../fields-PhumHk9B.js';
import '../../../../log-format-0j9xpxM5.js';

interface DetailHeaderProps {
    def: IntegrationDef;
    data: IntegrationDetailDto;
    hasAnySecret: boolean;
}
/** Cabeçalho (voltar, nome, status, última alteração, botão dos logs de debug à direita) e aviso de chave de criptografia ausente. */
declare function DetailHeader({ def, data, hasAnySecret }: DetailHeaderProps): React.JSX.Element;

export { DetailHeader };
