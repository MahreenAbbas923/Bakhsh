import {beforeEach,describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter,Route,Routes} from 'react-router-dom';
import {DonationWizardPage} from './DonationWizardPage';
import {createDonationDraft,getDonationDraft,updateDonationFoodDetails,type DonationDraft} from '../../services/api/donationDrafts';
vi.mock('../../services/api/donationDrafts',async()=>{
 const actual=await vi.importActual<typeof import('../../services/api/donationDrafts')>('../../services/api/donationDrafts');
 return {...actual,createDonationDraft:vi.fn(),getDonationDraft:vi.fn(),updateDonationFoodDetails:vi.fn(),uploadDonationImage:vi.fn(),getDonationImage:vi.fn()};
});
const saved:DonationDraft={
 id:'11111111-1111-4111-8111-111111111111',status:'DRAFT',foodName:'Fresh cooked meals',
 foodCategory:'COOKED_MEALS',description:'Ready to share',quantity:8.5,unit:'PORTIONS',
 dietaryType:'VEGETARIAN',dietaryDetails:'No meat',allergens:['Milk','Wheat'],
 allergenDisclosure:null,image:null,foodSafety:null,pickup:null,createdAt:'2026-12-16T00:00:00.000Z',updatedAt:'2026-12-16T00:00:00.000Z',
};
function mount(path='/donations/new'){
 return render(<MemoryRouter initialEntries={[path]}><Routes>
  <Route path="/donations/new" element={<DonationWizardPage/>}/>
  <Route path="/donations/:id/edit" element={<DonationWizardPage/>}/>
 </Routes></MemoryRouter>);
}
describe('Food Details wizard',()=>{
 beforeEach(()=>vi.resetAllMocks());
 it('checks valid food name and positive quantity before creating a draft',async()=>{
  mount();fireEvent.click(screen.getByRole('button',{name:/save draft/i}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a food name');
  expect(createDonationDraft).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/food name/i),{target:{value:'Fresh cooked meals'}});
  fireEvent.change(screen.getByLabelText(/quantity/i),{target:{value:'0'}});
  fireEvent.click(screen.getByRole('button',{name:/save draft/i}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Quantity must be greater than zero');
 });
 it('saves the values through the central API service and preserves draft link',async()=>{
  vi.mocked(createDonationDraft).mockResolvedValue({data:saved});
  mount();
  fireEvent.change(screen.getByLabelText(/food name/i),{target:{value:'Fresh cooked meals'}});
  fireEvent.change(screen.getByLabelText(/quantity/i),{target:{value:'8.5'}});
  fireEvent.change(screen.getByLabelText(/allergens/i),{target:{value:'Milk, Wheat'}});
  fireEvent.click(screen.getByRole('button',{name:/save draft/i}));
  await waitFor(()=>expect(createDonationDraft).toHaveBeenCalledWith(expect.objectContaining({foodName:'Fresh cooked meals',quantity:8.5,allergens:['Milk','Wheat'],unit:'PORTIONS'})));
  expect(await screen.findByText('Food details saved as a private draft.')).toBeInTheDocument();
 });
 it('reopens a saved draft, preserves dietary fields and updates it',async()=>{
  vi.mocked(getDonationDraft).mockResolvedValue({data:saved});
  vi.mocked(updateDonationFoodDetails).mockResolvedValue({data:{...saved,quantity:9,foodName:'Updated meals'}});
  mount('/donations/'+saved.id+'/edit');
  expect(await screen.findByDisplayValue('Fresh cooked meals')).toBeInTheDocument();
  expect(screen.getByDisplayValue('Milk, Wheat')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText(/quantity/i),{target:{value:'9'}});
  fireEvent.click(screen.getByRole('button',{name:/save draft/i}));
  await waitFor(()=>expect(updateDonationFoodDetails).toHaveBeenCalledWith(saved.id,expect.objectContaining({quantity:9})));
  expect(createDonationDraft).not.toHaveBeenCalled();
 });
 it('shows an error state when the existing draft cannot be loaded',async()=>{
  vi.mocked(getDonationDraft).mockRejectedValue(new Error('offline'));
  mount('/donations/'+saved.id+'/edit');
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load draft');
 });
});
