import { PlatformContext, PlatformClients, PlatformHttpClient } from 'jfrog-workers';
import { createMock, DeepMocked } from '@golevelup/ts-jest';
import runWorker from './worker';

describe("scheduled-artifact-cleanup tests", () => {
    let context: DeepMocked<PlatformContext>;
    let properties: Record<string, string>;
    const request = { triggerID: 'test-trigger' };

    beforeEach(() => {
        properties = { repos: 'repo-a, repo-b', disablePropertiesSupport: 'true' };
        context = createMock<PlatformContext>({
            clients: createMock<PlatformClients>({
                platformHttp: createMock<PlatformHttpClient>({
                    post: jest.fn().mockResolvedValue({
                        status: 200,
                        data: {
                            results: [
                                { repo: 'repo-a', path: '.', name: 'old.jar', type: 'file', size: 1 },
                                { repo: 'repo-b', path: 'org/foo', name: 'old.pom', type: 'file', size: 1 },
                            ],
                        },
                    }),
                    delete: jest.fn().mockResolvedValue({ status: 204 }),
                })
            })
        });
        context.properties.get = jest.fn().mockImplementation((key: string) => properties[key]);
    })

    it('fails when no repos property is set', async () => {
        delete properties.repos;
        await expect(runWorker(context, request)).resolves.toEqual({
            message: 'repos property must be specified before initiating cleanup.'
        });
        expect(context.clients.platformHttp.post).not.toHaveBeenCalled();
    })

    it('only lists items by default (dry run)', async () => {
        await expect(runWorker(context, request)).resolves.toEqual({ message: '2 item(s) processed' });
        expect(context.clients.platformHttp.post).toHaveBeenCalledWith(
            '/artifactory/api/search/aql',
            expect.stringContaining('{"repo":"repo-a"},{"repo":"repo-b"}'),
            expect.anything()
        );
        expect(context.clients.platformHttp.delete).not.toHaveBeenCalled();
    })

    it('deletes items when dryRun is false', async () => {
        properties.dryRun = 'false';
        await expect(runWorker(context, request)).resolves.toEqual({ message: '2 item(s) processed' });
        expect(context.clients.platformHttp.delete).toHaveBeenCalledWith('/artifactory/repo-a/old.jar');
        expect(context.clients.platformHttp.delete).toHaveBeenCalledWith('/artifactory/repo-b/org/foo/old.pom');
    })

    it('falls back to defaults when context.properties.get throws', async () => {
        context.properties.get = jest.fn().mockImplementation(() => {
            throw new Error('not found');
        });
        await expect(runWorker(context, request)).resolves.toEqual({
            message: 'repos property must be specified before initiating cleanup.'
        });
    })
});
