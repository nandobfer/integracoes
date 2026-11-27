import { IntegrationTester } from '../../../../../server/tester.js';
import '../../../../../core/log-format.js';

/** Testes de conexão das integrações de custo de IA (OPE-203): PTAX do Banco Central e catálogo do models.dev. */
declare const testFxPtax: IntegrationTester;
declare const testModelsDev: IntegrationTester;

export { testFxPtax, testModelsDev };
