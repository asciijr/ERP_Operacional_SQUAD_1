import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateLeadDto } from './update-lead.dto';

async function errorsOf(plain: object): Promise<string[]> {
  const errors = await validate(plainToInstance(UpdateLeadDto, plain));
  return errors.map((error) => error.property);
}

describe('UpdateLeadDto', () => {
  it('deve aceitar body vazio (todos os campos são opcionais)', async () => {
    await expect(errorsOf({})).resolves.toEqual([]);
  });

  it('deve aceitar null nos campos anuláveis (contactPhone e ownerId)', async () => {
    await expect(errorsOf({ contactPhone: null, ownerId: null })).resolves.toEqual([]);
  });

  it.each(['contactName', 'organization', 'need', 'source'])(
    'deve recusar null em %s, que é obrigatório no banco',
    async (field) => {
      await expect(errorsOf({ [field]: null })).resolves.toEqual([field]);
    },
  );

  it.each(['contactName', 'organization', 'need', 'source'])(
    'deve recusar texto vazio em %s',
    async (field) => {
      await expect(errorsOf({ [field]: '' })).resolves.toEqual([field]);
    },
  );
});
