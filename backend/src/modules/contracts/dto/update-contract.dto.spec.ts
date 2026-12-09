import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateContractDto } from './update-contract.dto';

async function errorsOf(plain: object): Promise<string[]> {
  const errors = await validate(plainToInstance(UpdateContractDto, plain));
  return errors.map((error) => error.property);
}

describe('UpdateContractDto (campos nulos)', () => {
  it('deve aceitar body vazio', async () => {
    await expect(errorsOf({})).resolves.toEqual([]);
  });

  it.each(['value', 'driveUrl'])(
    'deve recusar %s nulo, que é obrigatório no banco',
    async (field) => {
      await expect(errorsOf({ [field]: null })).resolves.toEqual([field]);
    },
  );

  it('deve tirar os espaços das pontas do driveUrl', () => {
    const dto = plainToInstance(UpdateContractDto, { driveUrl: '  https://drive.exemplo.com/x  ' });
    expect(dto.driveUrl).toBe('https://drive.exemplo.com/x');
  });
});
