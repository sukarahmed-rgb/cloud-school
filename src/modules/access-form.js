// @ts-check
// The form pieces the access controls build with.
import { showToast } from './dom-utils.js';

export function field(form, label, name, type = 'text') {
  const wrapper = document.createElement('label');
  wrapper.className = 'block my-3 font-bold';
  wrapper.textContent = label;
  const input = document.createElement('input');
  input.name = name;
  input.type = type;
  input.required = true;
  input.className = 'block w-full p-3 rounded';
  wrapper.append(input);
  form.append(wrapper);
  return input;
}
export function select(form, label, name, choices) {
  const wrapper = document.createElement('label');
  wrapper.className = 'block my-3 font-bold';
  wrapper.textContent = label;
  const input = document.createElement('select');
  input.name = name;
  input.required = true;
  input.className = 'block w-full p-3 rounded';
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = 'اختر';
  input.append(blank);
  for (const [value, text] of choices) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    input.append(option);
  }
  wrapper.append(input);
  form.append(wrapper);
}
/** Send the form, then say what happened in the status line. */
async function submitForm(event, form, button, status, submit) {
  event.preventDefault();
  button.disabled = true;
  try {
    const data = Object.fromEntries(new FormData(form).entries());
    const result = await submit(data);
    status.textContent = result?.token
      ? `رمز دعوة ولي الأمر، صالح ٧ أيام: ${result.token}`
      : 'تم حفظ التغيير بنجاح';
    showToast('تم حفظ التغيير');
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

export function action(container, title, build, submit) {
  const form = document.createElement('form');
  form.className = 'card p-4 my-4 border-2 rounded-xl';
  const heading = document.createElement('h3');
  heading.textContent = title;
  form.append(heading);
  build(form);
  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'p-3 rounded font-bold my-3';
  button.textContent = title;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  form.append(button, status);
  form.addEventListener('submit', (event) => submitForm(event, form, button, status, submit));
  container.append(form);
}
